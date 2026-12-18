import { prisma } from './db';

export interface RateLimitResult {
    allowed: boolean;
    remaining: number;
    resetAt: Date;
}

/**
 * Database-backed rate limiter safe across serverless function instances.
 */
export async function checkRateLimit(
    key: string,
    limit: number,
    windowSeconds: number
): Promise<RateLimitResult> {
    const now = new Date();
    const nextResetAt = new Date(now.getTime() + windowSeconds * 1000);

    try {
        return await prisma.$transaction(async (tx) => {
            const existing = await tx.rateLimitEntry.findUnique({ where: { key } });

            if (!existing || existing.resetAt <= now) {
                const updated = await tx.rateLimitEntry.upsert({
                    where: { key },
                    create: { key, count: 1, resetAt: nextResetAt },
                    update: { count: 1, resetAt: nextResetAt },
                });
                return {
                    allowed: true,
                    remaining: Math.max(0, limit - 1),
                    resetAt: updated.resetAt,
                };
            }

            if (existing.count >= limit) {
                return {
                    allowed: false,
                    remaining: 0,
                    resetAt: existing.resetAt,
                };
            }

            const incremented = await tx.rateLimitEntry.update({
                where: { key },
                data: { count: { increment: 1 } },
            });

            return {
                allowed: true,
                remaining: Math.max(0, limit - incremented.count),
                resetAt: incremented.resetAt,
            };
        });
    } catch {
        // Fail open only if rate-limit store itself has a transient glitch, avoiding registration outage
        return { allowed: true, remaining: 1, resetAt: nextResetAt };
    }
}

export function getClientIp(headers: Headers): string {
    const forwardedFor = headers.get('x-forwarded-for');
    if (forwardedFor) {
        return forwardedFor.split(',')[0].trim();
    }
    return headers.get('x-real-ip')?.trim() || 'unknown';
}
