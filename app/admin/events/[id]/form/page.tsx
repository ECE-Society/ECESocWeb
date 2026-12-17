import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';
import { FormBuilder } from '@/modules/admin/components/form-builder';
import { getDefaultEventFormFields, type FormFieldDefinition } from '@/modules/events/lib/form-schema';

export const dynamic = 'force-dynamic';

export default async function EventFormBuilderPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const { id } = await params;
    const event = await prisma.event.findUnique({
        where: { id },
        include: { form: true },
    });
    if (!event) notFound();

    const fields = (
        Array.isArray(event.form?.schema) ? event.form?.schema : getDefaultEventFormFields()
    ) as FormFieldDefinition[];

    return (
        <AdminShell
            session={session}
            title={`Form Builder · ${event.title}`}
            subtitle="Design custom fields, validation rules, conditional visibility, and live-preview before publishing."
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
            <FormBuilder
                eventId={event.id}
                eventSlug={event.slug}
                eventTitle={event.title}
                initialFields={fields}
            />
        </AdminShell>
    );
}
