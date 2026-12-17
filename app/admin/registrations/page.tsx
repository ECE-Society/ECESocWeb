import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { RegistrationsTable, type AdminRegistrationRow } from '@/modules/admin/components/registrations-table';

export const dynamic = 'force-dynamic';

export default async function AllRegistrationsPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const [events, registrations] = await Promise.all([
        prisma.event.findMany({
            select: { id: true, title: true },
            orderBy: { startDate: 'desc' },
        }),
        prisma.registration.findMany({
            take: 250,
            orderBy: { registeredAt: 'desc' },
            include: {
                event: { select: { id: true, title: true, slug: true } },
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
        }),
    ]);

    const rows: AdminRegistrationRow[] = registrations.map((r) => ({
        id: r.id,
        registrationCode: r.registrationCode,
        participantName: r.participantName,
        participantEmail: r.participantEmail,
        participantPhone: r.participantPhone,
        status: r.status,
        registeredAt: r.registeredAt.toISOString(),
        formData: (r.formData && typeof r.formData === 'object' ? r.formData : {}) as Record<string, unknown>,
        event: r.event,
        sheetSync: r.sheetSync
            ? {
                  ...r.sheetSync,
                  syncedAt: r.sheetSync.syncedAt ? r.sheetSync.syncedAt.toISOString() : null,
              }
            : null,
    }));

    return (
        <AdminShell
            session={session}
            title="All Registrations"
            subtitle="Search, inspect, export CSV, and monitor Google Sheets sync status across events."
        >
            <RegistrationsTable registrations={rows} events={events} />
        </AdminShell>
    );
}
