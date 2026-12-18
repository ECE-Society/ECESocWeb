import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const publishSchema = z.object({
    status: z.enum(['DRAFT', 'PUBLISHED', 'REGISTRATION_CLOSED', 'COMPLETED', 'CANCELLED']),
});

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const body = await req.json();
        const { status } = publishSchema.parse(body);

        const updated = await prisma.event.update({
            where: { id },
            data: { status },
        });

        return NextResponse.json({ event: updated });
    } catch (err) {
        return handleApiError(err);
    }
}
