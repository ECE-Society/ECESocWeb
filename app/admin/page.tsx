import Link from 'next/link';
import { redirect } from 'next/navigation';
import { CalendarDays, CheckCircle2, Clock, FileSpreadsheet, PlusCircle, Users } from 'lucide-react';
import { getAdminSession } from '@/lib/auth';
import { prisma } from '@/lib/db';
import { AdminShell } from '@/modules/admin/components/admin-shell';

export const dynamic = 'force-dynamic';

export default async function AdminOverviewPage() {
    const session = await getAdminSession();
    if (!session) redirect('/admin/login');

    const [events, totalRegistrations, recentRegistrations, syncGrouped] = await Promise.all([
        prisma.event.findMany({
            orderBy: { startDate: 'desc' },
            include: {
                _count: { select: { registrations: { where: { status: 'CONFIRMED' } } } },
            },
        }),
        prisma.registration.count({ where: { status: 'CONFIRMED' } }),
        prisma.registration.findMany({
            take: 8,
            orderBy: { registeredAt: 'desc' },
            include: {
                event: { select: { id: true, title: true } },
                sheetSync: { select: { status: true } },
            },
        }),
        prisma.sheetSync.groupBy({ by: ['status'], _count: true }),
    ]);

    const now = new Date();
    const upcomingEvents = events.filter((e) => e.status === 'PUBLISHED' && e.endDate >= now).length;
    const completedEvents = events.filter((e) => e.status === 'COMPLETED' || e.endDate < now).length;
    const syncedCount = syncGrouped.find((s) => s.status === 'SYNCED')?._count ?? 0;

    return (
        <AdminShell
            session={session}
            title="Event Overview"
            subtitle="Monitor live registrations, upcoming events, and Google Sheets sync health."
            actions={
                <Link
                    href="/admin/events/new"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full bg-[#2DD4BF] text-[#080808] font-black uppercase tracking-wider text-xs hover:shadow-[0_0_25px_rgba(45,212,191,0.45)] transition-all"
                >
                    <PlusCircle className="w-4 h-4" />
                    New Event
                </Link>
            }
        >
            {/* Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                {[
                    { label: 'Total Events', value: events.length, icon: CalendarDays },
                    { label: 'Upcoming / Live', value: upcomingEvents, icon: Clock },
                    { label: 'Completed Events', value: completedEvents, icon: CheckCircle2 },
                    { label: 'Total Registrations', value: totalRegistrations, icon: Users },
                ].map((stat) => {
                    const Icon = stat.icon;
                    return (
                        <div key={stat.label} className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 flex items-center justify-between">
                            <div>
                                <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                                    {stat.label}
                                </span>
                                <span className="text-3xl font-black text-white font-headline mt-1 block">
                                    {stat.value}
                                </span>
                            </div>
                            <div className="w-11 h-11 rounded-2xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/25 flex items-center justify-center text-[#2DD4BF]">
                                <Icon className="w-5 h-5" />
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
                {/* Event-wise Registration Stats */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-black uppercase tracking-wider font-headline">
                            Event-Wise Registrations
                        </h2>
                        <Link href="/admin/events" className="text-xs font-bold text-[#2DD4BF] hover:underline">
                            Manage All →
                        </Link>
                    </div>
                    {events.length === 0 ? (
                        <p className="text-sm text-neutral-400 py-6">
                            No events created yet. Create your first event to start collecting registrations.
                        </p>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {events.slice(0, 6).map((ev) => (
                                <Link
                                    key={ev.id}
                                    href={`/admin/events/${ev.id}/registrations`}
                                    className="py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.02] px-2 rounded-xl transition-colors"
                                >
                                    <div className="min-w-0">
                                        <p className="font-bold text-white truncate">{ev.title}</p>
                                        <span className="text-xs font-mono text-neutral-400">{ev.status}</span>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="text-sm font-black text-[#2DD4BF] font-headline">
                                            {ev._count.registrations}
                                            {ev.maxCapacity ? ` / ${ev.maxCapacity}` : ''}
                                        </span>
                                        <span className="block text-[10px] text-neutral-400 uppercase tracking-wider">
                                            Registered
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                {/* Recent Registrations */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <h2 className="text-lg font-black uppercase tracking-wider font-headline">
                                Recent Registrations
                            </h2>
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/10 border border-[#2DD4BF]/25 text-[10px] font-mono text-[#2DD4BF]">
                                <FileSpreadsheet className="w-3 h-3" />
                                {syncedCount} synced
                            </span>
                        </div>
                        <Link href="/admin/registrations" className="text-xs font-bold text-[#2DD4BF] hover:underline">
                            View All →
                        </Link>
                    </div>
                    {recentRegistrations.length === 0 ? (
                        <p className="text-sm text-neutral-400 py-6">No registrations received yet.</p>
                    ) : (
                        <div className="divide-y divide-white/5">
                            {recentRegistrations.map((reg) => (
                                <div key={reg.id} className="py-3 flex items-center justify-between gap-4">
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-white truncate">{reg.participantName}</p>
                                        <p className="text-xs text-neutral-400 truncate">
                                            {reg.event.title} · {reg.participantEmail}
                                        </p>
                                    </div>
                                    <div className="text-right shrink-0">
                                        <span className="font-mono text-[11px] text-[#2DD4BF] block">
                                            {reg.registrationCode}
                                        </span>
                                        <span className="text-[10px] font-mono text-neutral-400">
                                            {reg.sheetSync?.status || 'PENDING'}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AdminShell>
    );
}
