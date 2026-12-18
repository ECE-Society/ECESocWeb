'use client';

import { useState } from 'react';
import { Download, Search, X } from 'lucide-react';

export interface AdminRegistrationRow {
    id: string;
    registrationCode: string;
    participantName: string;
    participantEmail: string;
    participantPhone: string | null;
    status: string;
    registeredAt: string;
    formData: Record<string, unknown>;
    event?: { id: string; title: string; slug: string };
    sheetSync: {
        status: string;
        attempts: number;
        lastError: string | null;
        syncedAt: string | null;
        sheetRowNumber: number | null;
    } | null;
}

interface RegistrationsTableProps {
    registrations: AdminRegistrationRow[];
    events?: { id: string; title: string }[];
    fixedEventId?: string;
}

export function RegistrationsTable({
    registrations,
    events = [],
    fixedEventId,
}: RegistrationsTableProps) {
    const [search, setSearch] = useState('');
    const [eventFilter, setEventFilter] = useState(fixedEventId || 'all');
    const [syncFilter, setSyncFilter] = useState('all');
    const [selected, setSelected] = useState<AdminRegistrationRow | null>(null);

    const filtered = registrations.filter((reg) => {
        if (!fixedEventId && eventFilter !== 'all' && reg.event?.id !== eventFilter) return false;
        if (syncFilter !== 'all' && (reg.sheetSync?.status || 'PENDING') !== syncFilter) return false;
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            const match =
                reg.participantName.toLowerCase().includes(q) ||
                reg.participantEmail.toLowerCase().includes(q) ||
                (reg.participantPhone || '').toLowerCase().includes(q) ||
                reg.registrationCode.toLowerCase().includes(q);
            if (!match) return false;
        }
        return true;
    });

    const exportEventId = fixedEventId || (eventFilter !== 'all' ? eventFilter : null);

    return (
        <div className="space-y-4">
            {/* Filters Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search name, email, phone, ID..."
                            className="w-full bg-[#161616] border border-white/10 rounded-full py-2.5 pl-10 pr-4 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                        />
                    </div>

                    {!fixedEventId && events.length > 0 && (
                        <select
                            value={eventFilter}
                            onChange={(e) => setEventFilter(e.target.value)}
                            className="bg-[#161616] border border-white/10 rounded-full px-4 py-2.5 text-xs font-semibold text-white focus:border-[#2DD4BF]/60"
                        >
                            <option value="all" className="bg-[#111]">All Events</option>
                            {events.map((ev) => (
                                <option key={ev.id} value={ev.id} className="bg-[#111]">
                                    {ev.title}
                                </option>
                            ))}
                        </select>
                    )}

                    <select
                        value={syncFilter}
                        onChange={(e) => setSyncFilter(e.target.value)}
                        className="bg-[#161616] border border-white/10 rounded-full px-4 py-2.5 text-xs font-semibold text-white focus:border-[#2DD4BF]/60"
                    >
                        <option value="all" className="bg-[#111]">All Sync Statuses</option>
                        <option value="SYNCED" className="bg-[#111]">Synced</option>
                        <option value="PENDING" className="bg-[#111]">Pending</option>
                        <option value="FAILED" className="bg-[#111]">Failed</option>
                        <option value="SKIPPED" className="bg-[#111]">Skipped</option>
                    </select>
                </div>

                {exportEventId && (
                    <a
                        href={`/api/admin/events/${exportEventId}/registrations/export`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white text-[#080808] font-bold uppercase tracking-wider text-xs hover:bg-[#2DD4BF] transition-colors"
                    >
                        <Download className="w-3.5 h-3.5" />
                        Export CSV
                    </a>
                )}
            </div>

            {/* Table */}
            <div className="rounded-3xl border border-white/10 bg-[#111]/90 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b border-white/10 text-[11px] font-mono uppercase tracking-wider text-neutral-400 bg-white/[0.02]">
                            <tr>
                                <th className="py-3.5 px-4">Reg ID</th>
                                {!fixedEventId && <th className="py-3.5 px-4">Event</th>}
                                <th className="py-3.5 px-4">Participant</th>
                                <th className="py-3.5 px-4">Phone</th>
                                <th className="py-3.5 px-4">Registered</th>
                                <th className="py-3.5 px-4">Sheet Sync</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/5">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={fixedEventId ? 5 : 6}
                                        className="py-12 text-center text-sm text-neutral-400"
                                    >
                                        No registrations match the current filters.
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((reg) => {
                                    const syncState = reg.sheetSync?.status || 'PENDING';
                                    const syncBadge =
                                        syncState === 'SYNCED'
                                            ? 'bg-[#2DD4BF]/15 text-[#2DD4BF] border-[#2DD4BF]/30'
                                            : syncState === 'FAILED'
                                              ? 'bg-red-500/15 text-red-300 border-red-500/30'
                                              : syncState === 'PENDING'
                                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                                : 'bg-white/5 text-neutral-400 border-white/10';

                                    return (
                                        <tr
                                            key={reg.id}
                                            onClick={() => setSelected(reg)}
                                            className="hover:bg-white/[0.03] cursor-pointer transition-colors"
                                        >
                                            <td className="py-3.5 px-4 font-mono text-xs text-[#2DD4BF] whitespace-nowrap">
                                                {reg.registrationCode}
                                            </td>
                                            {!fixedEventId && (
                                                <td className="py-3.5 px-4 text-neutral-200 font-medium whitespace-nowrap">
                                                    {reg.event?.title || '-'}
                                                </td>
                                            )}
                                            <td className="py-3.5 px-4">
                                                <div className="font-semibold text-white">{reg.participantName}</div>
                                                <div className="text-xs text-neutral-400">{reg.participantEmail}</div>
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-xs text-neutral-300 whitespace-nowrap">
                                                {reg.participantPhone || '-'}
                                            </td>
                                            <td className="py-3.5 px-4 text-xs text-neutral-400 whitespace-nowrap">
                                                {new Date(reg.registeredAt).toLocaleString()}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider border ${syncBadge}`}>
                                                    {syncState}
                                                </span>
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Detail Modal */}
            {selected && (
                <div
                    className="fixed inset-0 z-[9999] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={() => setSelected(null)}
                >
                    <div
                        className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-3xl border border-white/15 bg-[#0e0e0e] p-6 sm:p-8 space-y-6"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
                            <div>
                                <span className="font-mono text-xs text-[#2DD4BF]">{selected.registrationCode}</span>
                                <h3 className="text-2xl font-black text-white font-headline mt-1">
                                    {selected.participantName}
                                </h3>
                                <p className="text-xs text-neutral-400">{selected.participantEmail}</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelected(null)}
                                aria-label="Close registration details"
                                className="p-2 rounded-full border border-white/15 bg-white/5 text-neutral-300 hover:text-white cursor-pointer"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="space-y-3">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400 block">
                                Submitted Form Data
                            </span>
                            <div className="rounded-2xl border border-white/10 bg-[#141414] divide-y divide-white/5">
                                {Object.entries(selected.formData || {}).map(([key, val]) => (
                                    <div key={key} className="p-3.5 flex flex-col sm:flex-row sm:justify-between gap-2 text-sm">
                                        <span className="font-mono text-xs text-neutral-400">{key}</span>
                                        <span className="text-neutral-200 sm:text-right break-all">
                                            {typeof val === 'object' && val !== null
                                                ? JSON.stringify(val)
                                                : String(val ?? '')}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {selected.sheetSync?.lastError && (
                            <div className="p-3.5 rounded-2xl border border-red-400/30 bg-red-500/10 text-xs text-red-300">
                                <strong>Last Sync Error:</strong> {selected.sheetSync.lastError}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
