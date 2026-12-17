import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (adminEmail && adminPassword) {
        const passwordHash = await bcrypt.hash(adminPassword, 12);
        await prisma.adminUser.upsert({
            where: { email: adminEmail },
            update: {
                name: process.env.ADMIN_NAME?.trim() || 'ECESOC Admin',
                passwordHash,
                role: 'SUPER_ADMIN',
            },
            create: {
                email: adminEmail,
                name: process.env.ADMIN_NAME?.trim() || 'ECESOC Admin',
                passwordHash,
                role: 'SUPER_ADMIN',
            },
        });
        console.log(`Seeded admin user: ${adminEmail}`);
    } else {
        console.log('Skipping AdminUser seed: ADMIN_EMAIL or ADMIN_PASSWORD not set in .env');
    }
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
