import { notFound, redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { EventEditor } from '@/modules/admin/components/event-editor';
import { buildInitialEditorState } from '@/modules/events/lib/event-editor-state';
import { SheetSyncPanel } from '@/modules/admin/components/sheet-sync-panel';

export const dynamic = 'force-dynamic';

export default async function EditEventPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const { id } = await params;
    const event = await prisma.event.findUnique({ where: { id } });
    if (!event) notFound();

    return (
        <AdminShell
            session={session}
            title={event.title}
            subtitle={`Manage configuration, publishing status, and Google Sheets sync (/events/${event.slug}).`}
        >
            <EventEditor initialData={buildInitialEditorState(event as unknown as Record<string, unknown>)} />
            <SheetSyncPanel eventId={event.id} />
        </AdminShell>
    );
}
