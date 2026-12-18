import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import { hashPassword, requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';

const createAdminSchema = z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(120),
    email: z.string().trim().toLowerCase().email('Enter a valid email address.'),
    password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
    role: z.enum(['ADMIN', 'SUPER_ADMIN']).default('ADMIN'),
});

export async function GET() {
    try {
        await requireAdminSession(['SUPER_ADMIN']);

        const users = await prisma.adminUser.findMany({
            orderBy: [{ role: 'asc' }, { createdAt: 'desc' }],
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                _count: {
                    select: { events: true },
                },
            },
        });

        return NextResponse.json({ users });
    } catch (err) {
        return handleApiError(err);
    }
}

export async function POST(req: NextRequest) {
    try {
        await requireAdminSession(['SUPER_ADMIN']);

        const body = await req.json();
        const data = createAdminSchema.parse(body);

        const passwordHash = await hashPassword(data.password);

        const user = await prisma.adminUser.create({
            data: {
                name: data.name,
                email: data.email,
                passwordHash,
                role: data.role,
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true,
                _count: {
                    select: { events: true },
                },
            },
        });

        return NextResponse.json({ user }, { status: 201 });
    } catch (err) {
        return handleApiError(err);
    }
}
