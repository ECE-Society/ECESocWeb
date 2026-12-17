import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

export async function GET(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const search = req.nextUrl.searchParams.get('q')?.trim() || '';
        const syncStatus = req.nextUrl.searchParams.get('syncStatus') || undefined;

        const event = await prisma.event.findUnique({
            where: { id },
            include: { form: true },
        });
        if (!event) {
            return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
        }

        const registrations = await prisma.registration.findMany({
            where: {
                eventId: id,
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
            include: {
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

        return NextResponse.json({ event, registrations });
    } catch (err) {
        return handleApiError(err);
    }
}
