import { redirect } from 'next/navigation';
import { getAdminSession } from '@/lib/auth';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { EventEditor } from '@/modules/admin/components/event-editor';

export const dynamic = 'force-dynamic';

export default async function NewEventPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    return (
        <AdminShell
            session={session}
            title="Create New Event"
            subtitle="Configure event details, media, capacity, and registration window."
        >
            <EventEditor />
        </AdminShell>
    );
}
