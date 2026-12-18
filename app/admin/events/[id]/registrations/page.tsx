import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { RegistrationsTable, type AdminRegistrationRow } from '@/modules/admin/components/registrations-table';
import { SheetSyncPanel } from '@/modules/admin/components/sheet-sync-panel';

export const dynamic = 'force-dynamic';

export default async function EventRegistrationsPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const { id } = await params;
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) notFound();

    const registrations = await prisma.registration.findMany({
        where: { eventId: id },
        orderBy: { registeredAt: 'desc' },
        include: {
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
    });

    const rows: AdminRegistrationRow[] = registrations.map((r) => ({
        id: r.id,
        registrationCode: r.registrationCode,
        participantName: r.participantName,
        participantEmail: r.participantEmail,
        participantPhone: r.participantPhone,
        status: r.status,
        registeredAt: r.registeredAt.toISOString(),
        formData: (r.formData && typeof r.formData === 'object' ? r.formData : {}) as Record<string, unknown>,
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
            title={`Registrations · ${event.title}`}
            subtitle={`${rows.length} total submission(s) recorded in database.`}
            actions={
                <Link
                    href={`/admin/events/${event.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/15 bg-white/5 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-white"
                >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to Event
                </Link>
            }
        >
            <SheetSyncPanel eventId={event.id} />
            <RegistrationsTable registrations={rows} fixedEventId={event.id} />
        </AdminShell>
    );
}
