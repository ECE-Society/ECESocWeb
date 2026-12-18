import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { eventInputSchema, handleApiError } from '@/lib/api-utils';
import { getDefaultEventFormFields } from '@/modules/events/lib/form-schema';

export async function GET() {
    try {
        await requireAdminSession();

        const [events, totalRegistrations, recentRegistrations, syncCounts] = await Promise.all([
            prisma.event.findMany({
                orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
                include: {
                    _count: {
                        select: {
                            registrations: { where: { status: 'CONFIRMED' } },
                        },
                    },
                    sheetSyncs: {
                        select: { status: true },
                    },
                },
            }),
            prisma.registration.count({ where: { status: 'CONFIRMED' } }),
            prisma.registration.findMany({
                take: 10,
                orderBy: { registeredAt: 'desc' },
                include: {
                    event: { select: { id: true, title: true, slug: true } },
                    sheetSync: { select: { status: true, lastError: true, syncedAt: true } },
                },
            }),
            prisma.sheetSync.groupBy({
                by: ['status'],
                _count: true,
            }),
        ]);

        const now = new Date();
        const overview = {
            totalEvents: events.length,
            upcomingEvents: events.filter((e) => e.status === 'PUBLISHED' && e.endDate >= now).length,
            completedEvents: events.filter((e) => e.status === 'COMPLETED' || e.endDate < now).length,
            totalRegistrations,
            syncSummary: syncCounts.reduce<Record<string, number>>((acc, row) => {
                acc[row.status] = row._count;
                return acc;
            }, {}),
        };

        const formattedEvents = events.map(({ sheetSyncs, _count, ...rest }) => {
            const syncStats = sheetSyncs.reduce<Record<string, number>>((acc, s) => {
                acc[s.status] = (acc[s.status] || 0) + 1;
                return acc;
            }, {});
            return {
                ...rest,
                confirmedRegistrations: _count.registrations,
                syncStats,
            };
        });

        return NextResponse.json({
            overview,
            events: formattedEvents,
            recentRegistrations,
        });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function POST(req: NextRequest) {
    try {
        const session = await requireAdminSession();
        const body = await req.json();
        const data = eventInputSchema.parse(body);

        if (data.endDate < data.startDate) {
            return NextResponse.json({ error: 'End date must be after start date.' }, { status: 400 });
        }
        if (
            data.registrationOpensAt &&
            data.registrationClosesAt &&
            data.registrationClosesAt < data.registrationOpensAt
        ) {
            return NextResponse.json(
                { error: 'Registration closing date must be after opening date.' },
                { status: 400 }
            );
        }

        const created = await prisma.event.create({
            data: {
                title: data.title,
                slug: data.slug,
                shortDescription: data.shortDescription,
                fullDescription: data.fullDescription,
                posterUrl: data.posterUrl,
                bannerUrl: data.bannerUrl,
                startDate: data.startDate,
                endDate: data.endDate,
                venue: data.venue,
                category: data.category,
                registrationOpensAt: data.registrationOpensAt,
                registrationClosesAt: data.registrationClosesAt,
                maxCapacity: data.maxCapacity,
                allowDuplicateEmail: data.allowDuplicateEmail,
                allowDuplicatePhone: data.allowDuplicatePhone,
                isFlagship: data.isFlagship,
                guidelines: data.guidelines,
                contactName: data.contactName,
                contactEmail: data.contactEmail,
                contactPhone: data.contactPhone,
                status: data.status,
                sheetAutoSync: data.sheetAutoSync,
                sheetTabName: data.sheetTabName,
                createdById: session.sub,
                form: {
                    create: {
                        schema: getDefaultEventFormFields(),
                        version: 1,
                    },
                },
            },
            include: { form: true },
        });

        return NextResponse.json({ event: created }, { status: 201 });
    } catch (err) {
        return handleApiError(err);
    }
}
