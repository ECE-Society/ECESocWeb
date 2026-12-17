'use client';

import { useState, useEffect, useCallback } from 'react';
import {
    AlertTriangle,
    CheckCircle2,
    Copy,
    ExternalLink,
    FileSpreadsheet,
    Loader2,
    RefreshCw,
} from 'lucide-react';

interface SheetStatusData {
    event: {
        id: string;
        title: string;
        spreadsheetId: string | null;
        spreadsheetUrl: string | null;
        sheetTabName: string;
        sheetAutoSync: boolean;
        sheetHeaderSyncedAt: string | null;
    };
    serviceAccountConfigured: boolean;
    serviceAccountEmail: string | null;
    counts: Record<string, number>;
    recentErrors: {
        id: string;
        lastError: string | null;
        attempts: number;
        registration: { registrationCode: string; participantEmail: string };
    }[];
}

export function SheetSyncPanel({ eventId }: { eventId: string }) {
    const [data, setData] = useState<SheetStatusData | null>(null);
    const [spreadsheetInput, setSpreadsheetInput] = useState('');
    const [tabName, setTabName] = useState('Registrations');
    const [loading, setLoading] = useState(true);
    const [connecting, setConnecting] = useState(false);
    const [retrying, setRetrying] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<string | null>(null);
    const [copiedEmail, setCopiedEmail] = useState(false);

    const loadStatus = useCallback(async () => {
        try {
            const res = await fetch(`/api/admin/events/${eventId}/sheets/status`);
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to load sheet status.');
            setData(json);
            if (json.event.spreadsheetId) setSpreadsheetInput(json.event.spreadsheetId);
            if (json.event.sheetTabName) setTabName(json.event.sheetTabName);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to load sheet status.');
        } finally {
            setLoading(false);
        }
    }, [eventId]);

    useEffect(() => {
        loadStatus();
    }, [loadStatus]);

    const handleConnect = async (createNew = false) => {
        setConnecting(true);
        setError(null);
        setNotice(null);
        try {
            const res = await fetch(`/api/admin/events/${eventId}/sheets/connect`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    spreadsheetInput: createNew ? undefined : spreadsheetInput,
                    createNew,
                    tabName,
                }),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not connect Google Sheet.');
            setNotice('Google Sheet connected and column headers synced.');
            await loadStatus();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Connection failed.');
        } finally {
            setConnecting(false);
        }
    };

    const handleRetry = async () => {
        setRetrying(true);
        setError(null);
        setNotice(null);
        try {
            const res = await fetch(`/api/admin/events/${eventId}/sheets/retry`, {
                method: 'POST',
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Retry failed.');
            setNotice(
                `Processed ${json.summary.processed}: ${json.summary.synced} synced, ${json.summary.failed} failed.`
            );
            await loadStatus();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Retry failed.');
        } finally {
            setRetrying(false);
        }
    };

    if (loading) {
        return (
            <div className="rounded-3xl border border-white/10 bg-[#111] p-6 text-sm text-neutral-400">
                Loading Google Sheets integration status...
            </div>
        );
    }

    if (!data) return null;

    return (
        <section
            id="google-sheets-sync"
            className="scroll-mt-28 rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-6"
        >
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-[#2DD4BF]/10 border border-[#2DD4BF]/25 flex items-center justify-center text-[#2DD4BF]">
                        <FileSpreadsheet className="w-5 h-5" />
                    </div>
                    <div>
                        <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                            Google Sheets Synchronization
                        </h2>
                        <p className="text-xs text-neutral-400">
                            Database-first sync · Automatic retries &amp; idempotent row updates
                        </p>
                    </div>
                </div>

                {data.event.spreadsheetUrl && (
                    <a
                        href={data.event.spreadsheetUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/35 text-[#2DD4BF] text-xs font-bold uppercase tracking-wider hover:bg-[#2DD4BF]/25 transition-colors"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Open Spreadsheet
                    </a>
                )}
            </div>

            {!data.serviceAccountConfigured ? (
                <div className="p-4 rounded-2xl border border-amber-400/30 bg-amber-500/10 text-amber-200 text-xs space-y-1">
                    <p className="font-bold">Google Service Account Credentials Missing</p>
                    <p className="text-amber-300/90">
                        Add <code className="font-mono">GOOGLE_SERVICE_ACCOUNT_EMAIL</code> and{' '}
                        <code className="font-mono">GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY</code> in your server{' '}
                        <code className="font-mono">.env</code> / Vercel environment variables to enable automatic sync.
                        Registrations will continue saving safely to PostgreSQL and sync once configured.
                    </p>
                </div>
            ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-white/10 bg-white/[0.03] text-xs">
                    <div className="space-y-0.5">
                        <span className="text-neutral-400 uppercase tracking-wider font-bold block">
                            Share target Google Sheets (Editor access) with:
                        </span>
                        <span className="font-mono text-[#2DD4BF] break-all">{data.serviceAccountEmail}</span>
                    </div>
                    <button
                        type="button"
                        onClick={() => {
                            if (data.serviceAccountEmail) {
                                navigator.clipboard?.writeText(data.serviceAccountEmail);
                                setCopiedEmail(true);
                                setTimeout(() => setCopiedEmail(false), 1800);
                            }
                        }}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 text-neutral-200 hover:text-white cursor-pointer"
                    >
                        <Copy className="w-3.5 h-3.5" />
                        {copiedEmail ? 'Copied' : 'Copy Email'}
                    </button>
                </div>
            )}

            {/* Sync Counts */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                    { label: 'Synced', key: 'SYNCED', cls: 'text-[#2DD4BF]' },
                    { label: 'Pending', key: 'PENDING', cls: 'text-amber-300' },
                    { label: 'Failed', key: 'FAILED', cls: 'text-red-400' },
                    { label: 'Skipped', key: 'SKIPPED', cls: 'text-neutral-400' },
                ].map((stat) => (
                    <div key={stat.key} className="p-4 rounded-2xl border border-white/10 bg-[#161616]">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                            {stat.label}
                        </span>
                        <span className={`text-2xl font-black font-headline ${stat.cls}`}>
                            {data.counts[stat.key] || 0}
                        </span>
                    </div>
                ))}
            </div>

            {/* Connect / Update Sheet Controls */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_180px_auto] gap-3 items-end">
                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                        Google Sheet URL or Spreadsheet ID
                    </label>
                    <input
                        type="text"
                        value={spreadsheetInput}
                        onChange={(e) => setSpreadsheetInput(e.target.value)}
                        placeholder="https://docs.google.com/spreadsheets/d/..."
                        className="w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60"
                    />
                </div>
                <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                        Tab Name
                    </label>
                    <input
                        type="text"
                        value={tabName}
                        onChange={(e) => setTabName(e.target.value)}
                        className="w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white focus:border-[#2DD4BF]/60"
                    />
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        disabled={connecting || !data.serviceAccountConfigured}
                        onClick={() => handleConnect(false)}
                        className="px-5 py-2.5 rounded-full bg-white text-[#080808] font-bold uppercase tracking-wider text-xs hover:bg-[#2DD4BF] transition-colors cursor-pointer disabled:opacity-50"
                    >
                        {connecting ? 'Connecting...' : 'Connect Sheet'}
                    </button>
                    <button
                        type="button"
                        disabled={retrying || !data.serviceAccountConfigured || !data.event.spreadsheetId}
                        onClick={handleRetry}
                        className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full border border-white/15 bg-white/5 text-white font-bold uppercase tracking-wider text-xs hover:border-[#2DD4BF]/50 cursor-pointer disabled:opacity-50"
                    >
                        {retrying ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                        Sync Pending / Failed
                    </button>
                </div>
            </div>

            {error && (
                <div role="alert" className="p-3.5 rounded-xl border border-red-400/30 bg-red-500/10 text-red-300 text-xs flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                </div>
            )}

            {notice && (
                <div role="status" className="p-3.5 rounded-xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF] text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{notice}</span>
                </div>
            )}

            {data.recentErrors.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-white/10">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-red-400 block">
                        Recent Sync Errors
                    </span>
                    <div className="space-y-1.5">
                        {data.recentErrors.map((errItem) => (
                            <div
                                key={errItem.id}
                                className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                            >
                                <span className="font-mono text-neutral-300">
                                    {errItem.registration.registrationCode} ({errItem.registration.participantEmail})
                                </span>
                                <span className="text-red-300 truncate max-w-lg">{errItem.lastError}</span>
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </section>
    );
}
