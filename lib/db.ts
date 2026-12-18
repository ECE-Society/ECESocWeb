import { PrismaClient } from '@prisma/client';

const globalForPrisma = globalThis as unknown as {
    prisma: PrismaClient | undefined;
};

function createPrismaClient() {
    const client = new PrismaClient({
        log:
            process.env.NODE_ENV === 'development'
                ? [
                      { emit: 'event', level: 'error' },
                      { emit: 'event', level: 'warn' },
                  ]
                : [{ emit: 'event', level: 'error' }],
    });

    client.$on('error', (event) => {
        // Neon serverless & PgBouncer close idle pooled TCP sockets after inactivity;
        // Prisma reconnects automatically on the next query, so skip benign idle-close noise.
        if (event.message.includes('kind: Closed')) {
            return;
        }
        console.error('[prisma:error]', event.message);
    });

    if (process.env.NODE_ENV === 'development') {
        client.$on('warn', (event) => {
            console.warn('[prisma:warn]', event.message);
        });
    }

    return client;
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== 'production') {
    globalForPrisma.prisma = prisma;
}
