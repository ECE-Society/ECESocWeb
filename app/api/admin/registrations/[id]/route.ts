import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const patchRegistrationSchema = z.object({
    status: z.enum(['CONFIRMED', 'CANCELLED']),
});

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const registration = await prisma.registration.findUnique({
            where: { id },
            include: {
                event: { select: { id: true, title: true, slug: true, spreadsheetUrl: true, form: true } },
                sheetSync: true,
            },
        });
        if (!registration) {
            return NextResponse.json({ error: 'Registration not found.' }, { status: 404 });
        }
        return NextResponse.json({ registration });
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
        const { status } = patchRegistrationSchema.parse(body);

        const updated = await prisma.registration.update({
            where: { id },
            data: { status },
        });
        return NextResponse.json({ registration: updated });
    } catch (err) {
        return handleApiError(err);
    }
}
