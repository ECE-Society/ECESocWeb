import { NextRequest, NextResponse, after } from 'next/server';
import { Prisma } from '@prisma/client';
import crypto from 'node:crypto';
import { prisma } from '@/lib/db';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { handleApiError } from '@/lib/api-utils';
import { computeRegistrationAvailability } from '@/modules/events/lib/event-queries';
import { validateDynamicSubmission } from '@/modules/events/lib/registration-validator';
import { syncRegistrationToSheet, processDueSheetSyncs } from '@/modules/events/lib/sheets-sync';
import type { FormFieldDefinition } from '@/modules/events/lib/form-schema';

function generateRegistrationCode(): string {
    const year = new Date().getFullYear();
    const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
    return `ECESOC-${year}-${rand}`;
}

class RegistrationConflictError extends Error {
    status: number;
    fieldErrors?: Record<string, string>;
    constructor(message: string, status = 400, fieldErrors?: Record<string, string>) {
        super(message);
        this.status = status;
        this.fieldErrors = fieldErrors;
    }
}

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ slug: string }> }
) {
    try {
        const { slug } = await context.params;
        const ip = getClientIp(req.headers);

        const rate = await checkRateLimit(`register:${slug}:${ip}`, 10, 300);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many registration requests. Please wait a few minutes and try again.' },
                { status: 429 }
            );
        }

        const rawBody = (await req.json()) as Record<string, unknown>;
        if (!rawBody || typeof rawBody !== 'object' || Array.isArray(rawBody)) {
            return NextResponse.json({ error: 'Invalid submission payload.' }, { status: 400 });
        }

        const eventWithForm = await prisma.event.findUnique({
            where: { slug },
            include: { form: true },
        });

        if (!eventWithForm || eventWithForm.status === 'DRAFT') {
            return NextResponse.json({ error: 'Event not found or not published.' }, { status: 404 });
        }

        const fields = (Array.isArray(eventWithForm.form?.schema)
            ? eventWithForm.form?.schema
            : []) as FormFieldDefinition[];

        const validated = validateDynamicSubmission(fields, rawBody);
        if (Object.keys(validated.fieldErrors).length > 0) {
            return NextResponse.json(
                {
                    error: 'Please correct the highlighted fields.',
                    fieldErrors: validated.fieldErrors,
                },
                { status: 400 }
            );
        }

        // Perform deadline, capacity & duplicate checks inside a Serializable transaction
        // so concurrent requests cannot oversell maxCapacity or bypass duplicate constraints.
        const created = await prisma.$transaction(
            async (tx) => {
                // Row-level lock on Event ensures concurrent requests serialize cleanly without P2034 errors
                await tx.$executeRaw`SELECT id FROM "Event" WHERE id = ${eventWithForm.id} FOR UPDATE`;

                const ev = await tx.event.findUnique({
                    where: { id: eventWithForm.id },
                });
                if (!ev) {
                    throw new RegistrationConflictError('Event not found.', 404);
                }

                const confirmedCount = await tx.registration.count({
                    where: { eventId: ev.id, status: 'CONFIRMED' },
                });

                const availability = computeRegistrationAvailability(ev, confirmedCount, new Date());
                if (!availability.canRegister) {
                    throw new RegistrationConflictError(
                        `Registration is unavailable: ${availability.label}.`,
                        409
                    );
                }

                if (!ev.allowDuplicateEmail && validated.participantEmail) {
                    const dupEmail = await tx.registration.findFirst({
                        where: {
                            eventId: ev.id,
                            status: 'CONFIRMED',
                            participantEmail: validated.participantEmail,
                        },
                        select: { id: true },
                    });
                    if (dupEmail) {
                        throw new RegistrationConflictError(
                            'A registration with this email address already exists for this event.',
                            409
                        );
                    }
                }

                if (!ev.allowDuplicatePhone && validated.participantPhone) {
                    const dupPhone = await tx.registration.findFirst({
                        where: {
                            eventId: ev.id,
                            status: 'CONFIRMED',
                            participantPhone: validated.participantPhone,
                        },
                        select: { id: true },
                    });
                    if (dupPhone) {
                        throw new RegistrationConflictError(
                            'A registration with this phone number already exists for this event.',
                            409
                        );
                    }
                }

                const registrationCode = generateRegistrationCode();
                const registration = await tx.registration.create({
                    data: {
                        registrationCode,
                        eventId: ev.id,
                        participantName: validated.participantName,
                        participantEmail: validated.participantEmail || 'not-provided@local',
                        participantPhone: validated.participantPhone,
                        formData: validated.cleanedData as Prisma.InputJsonValue,
                        status: 'CONFIRMED',
                        sheetSync: {
                            create: {
                                eventId: ev.id,
                                status: ev.spreadsheetId && ev.sheetAutoSync ? 'PENDING' : 'SKIPPED',
                                lastError:
                                    ev.spreadsheetId && ev.sheetAutoSync
                                        ? null
                                        : 'Google Sheet not configured for this event.',
                            },
                        },
                    },
                    include: { sheetSync: true },
                });

                return { registration, shouldSync: Boolean(ev.spreadsheetId && ev.sheetAutoSync) };
            },
            { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
        );

        // Non-blocking background sync via Next.js after() — also heals due retries without high-frequency cron
        if (created.shouldSync) {
            after(async () => {
                try {
                    await syncRegistrationToSheet(created.registration.id);
                    await processDueSheetSyncs({ eventId: created.registration.eventId, limit: 5 });
                } catch (syncErr) {
                    console.error('[SheetSync after() error]', syncErr);
                }
            });
        }

        return NextResponse.json(
            {
                registration: {
                    id: created.registration.id,
                    registrationCode: created.registration.registrationCode,
                    participantName: created.registration.participantName,
                    participantEmail: created.registration.participantEmail,
                    registeredAt: created.registration.registeredAt,
                    status: created.registration.status,
                },
            },
            { status: 201 }
        );
    } catch (err) {
        if (err instanceof RegistrationConflictError) {
            return NextResponse.json(
                { error: err.message, fieldErrors: err.fieldErrors },
                { status: err.status }
            );
        }
        return handleApiError(err);
    }
}
