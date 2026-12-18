import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { eventPatchSchema, handleApiError } from '@/lib/api-utils';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const event = await prisma.event.findUnique({
            where: { id },
            include: {
                form: true,
                _count: {
                    select: {
                        registrations: true,
                    },
                },
                sheetSyncs: {
                    select: { status: true },
                },
            },
        });

        if (!event) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const confirmedCount = await prisma.registration.count({
            where: { eventId: id, status: 'CONFIRMED' },
        });

        const syncSummary = event.sheetSyncs.reduce<Record<string, number>>((acc, row) => {
            acc[row.status] = (acc[row.status] || 0) + 1;
            return acc;
        }, {});

        const eventData = { ...event, sheetSyncs: undefined };
        delete eventData.sheetSyncs;

        return NextResponse.json({
            event: {
                ...eventData,
                confirmedRegistrations: confirmedCount,
                syncSummary,
            },
        });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const body = await req.json();
        const data = eventPatchSchema.parse(body);

        const existing = await prisma.event.findUnique({ where: { id } });
        if (!existing) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const nextStart = data.startDate ?? existing.startDate;
        const nextEnd = data.endDate ?? existing.endDate;
        if (nextEnd < nextStart) {
            return NextResponse.json({ error: 'End date must be after start date.' }, { status: 400 });
        }

        const updated = await prisma.event.update({
            where: { id },
            data: {
                ...(data.title !== undefined && { title: data.title }),
                ...(data.slug !== undefined && { slug: data.slug }),
                ...(data.shortDescription !== undefined && { shortDescription: data.shortDescription }),
                ...(data.fullDescription !== undefined && { fullDescription: data.fullDescription }),
                ...(data.posterUrl !== undefined && { posterUrl: data.posterUrl }),
                ...(data.bannerUrl !== undefined && { bannerUrl: data.bannerUrl }),
                ...(data.startDate !== undefined && { startDate: data.startDate }),
                ...(data.endDate !== undefined && { endDate: data.endDate }),
                ...(data.venue !== undefined && { venue: data.venue }),
                ...(data.category !== undefined && { category: data.category }),
                ...(data.registrationOpensAt !== undefined && { registrationOpensAt: data.registrationOpensAt }),
                ...(data.registrationClosesAt !== undefined && { registrationClosesAt: data.registrationClosesAt }),
                ...(data.maxCapacity !== undefined && { maxCapacity: data.maxCapacity }),
                ...(data.allowDuplicateEmail !== undefined && { allowDuplicateEmail: data.allowDuplicateEmail }),
                ...(data.allowDuplicatePhone !== undefined && { allowDuplicatePhone: data.allowDuplicatePhone }),
                ...(data.isFlagship !== undefined && { isFlagship: data.isFlagship }),
                ...(data.guidelines !== undefined && { guidelines: data.guidelines }),
                ...(data.contactName !== undefined && { contactName: data.contactName }),
                ...(data.contactEmail !== undefined && { contactEmail: data.contactEmail }),
                ...(data.contactPhone !== undefined && { contactPhone: data.contactPhone }),
                ...(data.status !== undefined && { status: data.status }),
                ...(data.sheetAutoSync !== undefined && { sheetAutoSync: data.sheetAutoSync }),
                ...(data.sheetTabName !== undefined && { sheetTabName: data.sheetTabName }),
            },
            include: { form: true },
        });

        return NextResponse.json({ event: updated });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        await prisma.event.delete({ where: { id } });
        return NextResponse.json({ ok: true });
    } catch (err) {
        return handleApiError(err);
    }
}
