import { NextRequest, NextResponse, after } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { getServiceAccountConfig, processDueSheetSyncs } from '@/modules/events/lib/sheets-sync';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const event = await prisma.event.findUnique({
            where: { id },
            select: {
                id: true,
                title: true,
                spreadsheetId: true,
                spreadsheetUrl: true,
                sheetTabName: true,
                sheetAutoSync: true,
                sheetHeaderSyncedAt: true,
            },
        });
        if (!event) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const [grouped, recentErrors] = await Promise.all([
            prisma.sheetSync.groupBy({
                by: ['status'],
                where: { eventId: id },
                _count: true,
            }),
            prisma.sheetSync.findMany({
                where: { eventId: id, status: 'FAILED' },
                take: 10,
                orderBy: { updatedAt: 'desc' },
                include: {
                    registration: { select: { registrationCode: true, participantEmail: true } },
                },
            }),
        ]);

        const counts = grouped.reduce<Record<string, number>>((acc, g) => {
            acc[g.status] = g._count;
            return acc;
        }, {});

        const config = getServiceAccountConfig();

        if (config.configured && event.spreadsheetId && event.sheetAutoSync && ((counts.PENDING || 0) > 0 || (counts.FAILED || 0) > 0)) {
            after(async () => {
                try {
                    await processDueSheetSyncs({ eventId: id, limit: 10 });
                } catch (syncErr) {
                    console.error('[SheetSync status after() error]', syncErr);
                }
            });
        }

        return NextResponse.json({
            event,
            serviceAccountConfigured: config.configured,
            serviceAccountEmail: config.email,
            counts,
            recentErrors,
        });
    } catch (err) {
        return handleApiError(err);
    }
}
