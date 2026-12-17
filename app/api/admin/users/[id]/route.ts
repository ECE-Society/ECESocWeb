import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { hashPassword, requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const updateAdminSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120).optional(),
    role: z.enum(['ADMIN', 'SUPER_ADMIN']).optional(),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128).optional(),
});

export async function PATCH(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAdminSession(['SUPER_ADMIN']);
        const { id } = await context.params;
        const body = await req.json();
        const data = updateAdminSchema.parse(body);

        const target = await prisma.adminUser.findUnique({
            where: { id },
            select: { id: true, role: true },
        });
        if (!target) {
            return NextResponse.json({ error: 'Admin user not found.' }, { status: 404 });
        }

        if (data.role && data.role !== target.role && target.role === 'SUPER_ADMIN') {
            if (target.id === session.sub) {
                return NextResponse.json(
                    { error: 'You cannot demote your own Super Admin account.' },
                    { status: 400 }
                );
            }
            const superAdminCount = await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN' } });
            if (superAdminCount <= 1) {
                return NextResponse.json(
                    { error: 'At least one Super Admin account must remain active.' },
                    { status: 400 }
                );
            }
        }

        const updateData: { name?: string; role?: 'ADMIN' | 'SUPER_ADMIN'; passwordHash?: string } = {};
        if (data.name !== undefined) updateData.name = data.name;
        if (data.role !== undefined) updateData.role = data.role;
        if (data.password !== undefined) updateData.passwordHash = await hashPassword(data.password);

        const user = await prisma.adminUser.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                _count: { select: { events: true } },
            },
        });

        return NextResponse.json({ user });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function DELETE(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        const session = await requireAdminSession(['SUPER_ADMIN']);
        const { id } = await context.params;

        if (id === session.sub) {
            return NextResponse.json(
                { error: 'You cannot delete your own currently signed-in account.' },
                { status: 400 }
            );
        }

        const target = await prisma.adminUser.findUnique({
            where: { id },
            select: { id: true, role: true },
        });
        if (!target) {
            return NextResponse.json({ error: 'Admin user not found.' }, { status: 404 });
        }

        if (target.role === 'SUPER_ADMIN') {
            const superAdminCount = await prisma.adminUser.count({ where: { role: 'SUPER_ADMIN' } });
            if (superAdminCount <= 1) {
                return NextResponse.json(
                    { error: 'At least one Super Admin account must remain active.' },
                    { status: 400 }
                );
            }
        }

        await prisma.adminUser.delete({ where: { id } });
        return NextResponse.json({ ok: true });
    } catch (err) {
        return handleApiError(err);
    }
}
