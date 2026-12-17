import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/db';
import {
    bootstrapInitialAdminIfEmpty,
    createSessionToken,
    setAdminSessionCookie,
    verifyPassword,
} from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';
import { handleApiError } from '@/lib/api-utils';

const loginSchema = z.object({
    email: z.string().trim().email('Valid email is required'),
    password: z.string().min(1, 'Password is required'),
});

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIp(req.headers);
        const rate = await checkRateLimit(`admin-login:${ip}`, 10, 300);
        if (!rate.allowed) {
            return NextResponse.json(
                { error: 'Too many login attempts. Please try again in a few minutes.' },
                { status: 429 }
            );
        }

        await bootstrapInitialAdminIfEmpty();

        const body = await req.json();
        const { email, password } = loginSchema.parse(body);
        const normalizedEmail = email.toLowerCase();

        const admin = await prisma.adminUser.findUnique({
            where: { email: normalizedEmail },
        });

        if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
            return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
        }

        const token = await createSessionToken({
            sub: admin.id,
            email: admin.email,
            name: admin.name,
            role: admin.role,
        });

        await setAdminSessionCookie(token);

        return NextResponse.json({
            user: {
                id: admin.id,
                email: admin.email,
                name: admin.name,
                role: admin.role,
            },
        });
    } catch (err) {
        return handleApiError(err);
    }
}
