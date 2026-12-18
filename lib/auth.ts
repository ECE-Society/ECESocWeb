import { cookies } from 'next/headers';
import { SignJWT, jwtVerify } from 'jose';
import bcrypt from 'bcryptjs';
import { prisma } from './db';
import type { AdminRole } from '@prisma/client';

export const SESSION_COOKIE_NAME = 'ecesoc_admin_session';
const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface AdminSessionPayload {
    sub: string;
    email: string;
    name: string;
    role: AdminRole;
}

function getAuthSecret(): Uint8Array {
    const secret = process.env.AUTH_SECRET;
    if (secret && secret.length >= 16) {
        return new TextEncoder().encode(secret);
    }
    if (process.env.NODE_ENV === 'production') {
        throw new Error('AUTH_SECRET environment variable must be set (min 16 chars) in production.');
    }
    // Development/test fallback only — derived from DATABASE_URL or fixed dev sentinel
    const devFallback = `ecesoc-dev-secret-${process.env.DATABASE_URL || 'local-testing-only'}`;
    return new TextEncoder().encode(devFallback);
}

export async function hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
}

export async function createSessionToken(payload: AdminSessionPayload): Promise<string> {
    return new SignJWT({
        email: payload.email,
        name: payload.name,
        role: payload.role,
    })
        .setProtectedHeader({ alg: 'HS256' })
        .setSubject(payload.sub)
        .setIssuedAt()
        .setExpirationTime(`${SESSION_DURATION_SECONDS}s`)
        .sign(getAuthSecret());
}

export async function verifySessionToken(token: string): Promise<AdminSessionPayload | null> {
    try {
        const { payload } = await jwtVerify(token, getAuthSecret());
        if (!payload.sub || typeof payload.email !== 'string' || typeof payload.role !== 'string') {
            return null;
        }
        return {
            sub: payload.sub,
            email: payload.email,
            name: typeof payload.name === 'string' ? payload.name : 'Admin',
            role: payload.role as AdminRole,
        };
    } catch {
        return null;
    }
}

export async function setAdminSessionCookie(token: string) {
    const cookieStore = await cookies();
    cookieStore.set(SESSION_COOKIE_NAME, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: SESSION_DURATION_SECONDS,
    });
}

export async function clearAdminSessionCookie() {
    const cookieStore = await cookies();
    cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Verifies the session cookie AND confirms the admin still exists in PostgreSQL.
 * Never trusts frontend state or token claims alone.
 */
export async function getAdminSession(): Promise<AdminSessionPayload | null> {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
        if (!token) return null;

        const payload = await verifySessionToken(token);
        if (!payload) return null;

        const user = await prisma.adminUser.findUnique({
            where: { id: payload.sub },
            select: { id: true, email: true, name: true, role: true },
        });
        if (!user) return null;

        return {
            sub: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
        };
    } catch {
        return null;
    }
}

export async function requireAdminSession(allowedRoles: AdminRole[] = ['SUPER_ADMIN', 'ADMIN']): Promise<AdminSessionPayload> {
    const session = await getAdminSession();
    if (!session) {
        throw new AuthError('Unauthorized: Admin login required.', 401);
    }
    if (!allowedRoles.includes(session.role)) {
        throw new AuthError('Forbidden: Insufficient permissions.', 403);
    }
    return session;
}

/**
 * Bootstraps initial admin user from env variables only when AdminUser table is empty.
 */
export async function bootstrapInitialAdminIfEmpty() {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminEmail || !adminPassword) return;

    const existingCount = await prisma.adminUser.count();
    if (existingCount > 0) return;

    const passwordHash = await hashPassword(adminPassword);
    await prisma.adminUser.create({
        data: {
            email: adminEmail,
            name: process.env.ADMIN_NAME?.trim() || 'ECESOC Admin',
            passwordHash,
            role: 'SUPER_ADMIN',
        },
    });
}

export class AuthError extends Error {
    status: number;
    constructor(message: string, status = 401) {
        super(message);
        this.name = 'AuthError';
        this.status = status;
    }
}
