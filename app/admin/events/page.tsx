import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ExternalLink, FormInput, PlusCircle, Settings, Users } from 'lucide-react';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminEventsListPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const events = await prisma.event.findMany({
        orderBy: [{ startDate: 'desc' }, { createdAt: 'desc' }],
        include: {
            _count: { select: { registrations: { where: { status: 'CONFIRMED' } } } },
        },
    });

    return (
        <AdminShell
            session={session}
            title="Events"
            subtitle="Create, configure, publish, duplicate, and manage all ECESOC events."
            actions={
                <Link
                    href="/admin/events/new"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#2DD4BF] text-[#080808] font-black uppercase tracking-wider text-xs hover:shadow-[0_0_25px_rgba(45,212,191,0.45)] transition-all"
                >
                    <PlusCircle className="w-4 h-4" />
                    Create Event
                </Link>
            }
        >
            {events.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-white/15 bg-[#111]/60 p-12 text-center space-y-4">
                    <p className="text-neutral-300 font-medium">No events in the database yet.</p>
                    <Link
                        href="/admin/events/new"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-[#080808] font-black uppercase tracking-wider text-xs hover:bg-[#2DD4BF] transition-colors"
                    >
                        <PlusCircle className="w-4 h-4" />
                        Create First Event
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {events.map((ev) => (
                        <div
                            key={ev.id}
                            className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 flex flex-col gap-5"
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div>
                                    <span className="text-[10px] font-mono uppercase tracking-widest text-[#2DD4BF]">
                                        {ev.category} · /events/{ev.slug}
                                    </span>
                                    <h2 className="text-2xl font-black text-white font-headline mt-1">
                                        {ev.title}
                                    </h2>
                                </div>
                                <span
                                    className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                                        ev.status === 'PUBLISHED'
                                            ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                            : 'border-white/15 bg-white/5 text-neutral-300'
                                    }`}
                                >
                                    {ev.status}
                                </span>
                            </div>

                            <p className="text-sm text-neutral-300 line-clamp-2">{ev.shortDescription}</p>

                            <div className="text-xs text-neutral-400 flex flex-wrap gap-4">
                                <span>{new Date(ev.startDate).toLocaleDateString()}</span>
                                <span>{ev.venue}</span>
                                <span className="text-neutral-200 font-semibold">
                                    {ev._count.registrations}
                                    {ev.maxCapacity ? ` / ${ev.maxCapacity}` : ''} Registered
                                </span>
                            </div>

                            <div className="mt-auto pt-4 border-t border-white/10 flex flex-wrap gap-2">
                                <Link
                                    href={`/admin/events/${ev.id}`}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#080808] text-xs font-bold uppercase tracking-wider hover:bg-[#2DD4BF] transition-colors"
                                >
                                    <Settings className="w-3.5 h-3.5" />
                                    Edit
                                </Link>
                                <Link
                                    href={`/admin/events/${ev.id}/form`}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white text-xs font-bold uppercase tracking-wider hover:border-[#2DD4BF]/50 transition-colors"
                                >
                                    <FormInput className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                    Form
                                </Link>
                                <Link
                                    href={`/admin/events/${ev.id}/registrations`}
                                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white text-xs font-bold uppercase tracking-wider hover:border-[#2DD4BF]/50 transition-colors"
                                >
                                    <Users className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                    Registrations
                                </Link>
                                {ev.status !== 'DRAFT' && (
                                    <Link
                                        href={`/events/${ev.slug}`}
                                        target="_blank"
                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-neutral-300 hover:text-[#2DD4BF] text-xs font-bold ml-auto"
                                    >
                                        <ExternalLink className="w-3.5 h-3.5" />
                                        Live
                                    </Link>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </AdminShell>
    );
}
