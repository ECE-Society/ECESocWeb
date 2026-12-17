import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

export async function GET(req: NextRequest) {
    try {
        await requireAdminSession();

        const eventId = req.nextUrl.searchParams.get('eventId') || undefined;
        const search = req.nextUrl.searchParams.get('q')?.trim() || '';
        const syncStatus = req.nextUrl.searchParams.get('syncStatus') || undefined;

        const registrations = await prisma.registration.findMany({
            where: {
                ...(eventId ? { eventId } : {}),
                ...(syncStatus ? { sheetSync: { is: { status: syncStatus as never } } } : {}),
                ...(search
                    ? {
                          OR: [
                              { participantName: { contains: search, mode: 'insensitive' } },
                              { participantEmail: { contains: search, mode: 'insensitive' } },
                              { participantPhone: { contains: search, mode: 'insensitive' } },
                              { registrationCode: { contains: search, mode: 'insensitive' } },
                          ],
                      }
                    : {}),
            },
            orderBy: { registeredAt: 'desc' },
            take: 250,
            include: {
                event: { select: { id: true, title: true, slug: true, spreadsheetUrl: true } },
                sheetSync: {
                    select: {
                        status: true,
                        attempts: true,
                        lastError: true,
                        syncedAt: true,
                        sheetRowNumber: true,
                    },
                },
            },
        });

        return NextResponse.json({ registrations });
    } catch (err) {
        return handleApiError(err);
    }
}
