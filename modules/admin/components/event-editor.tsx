'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
    Copy,
    ExternalLink,
    FileSpreadsheet,
    FormInput,
    Loader2,
    Save,
    Trash2,
    Upload,
    Users,
} from 'lucide-react';
import { slugifyEventTitle } from '@/modules/events/lib/event-queries';

export interface EventEditorData {
    id?: string;
    title: string;
    slug: string;
    shortDescription: string;
    fullDescription: string;
    posterUrl: string;
    bannerUrl: string;
    startDate: string;
    endDate: string;
    venue: string;
    category: string;
    registrationOpensAt: string;
    registrationClosesAt: string;
    maxCapacity: string;
    allowDuplicateEmail: boolean;
    allowDuplicatePhone: boolean;
    isFlagship: boolean;
    guidelines: string;
    contactName: string;
    contactEmail: string;
    contactPhone: string;
    status: 'DRAFT' | 'PUBLISHED' | 'REGISTRATION_CLOSED' | 'COMPLETED' | 'CANCELLED';
    sheetAutoSync: boolean;
    sheetTabName: string;
}

function toDatetimeLocalValue(iso?: string | Date | null): string {
    if (!iso) return '';
    const d = typeof iso === 'string' ? new Date(iso) : iso;
    if (Number.isNaN(d.getTime())) return '';
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 16);
}

export function buildInitialEditorState(raw?: Record<string, unknown> | null): EventEditorData {
    if (!raw) {
        const now = new Date();
        const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const dayAfter = new Date(tomorrow.getTime() + 4 * 60 * 60 * 1000);
        return {
            title: '',
            slug: '',
            shortDescription: '',
            fullDescription: '',
            posterUrl: '',
            bannerUrl: '',
            startDate: toDatetimeLocalValue(tomorrow),
            endDate: toDatetimeLocalValue(dayAfter),
            venue: 'BIT Mesra',
            category: 'Event',
            registrationOpensAt: toDatetimeLocalValue(now),
            registrationClosesAt: toDatetimeLocalValue(tomorrow),
            maxCapacity: '',
            allowDuplicateEmail: false,
            allowDuplicatePhone: false,
            isFlagship: false,
            guidelines: '',
            contactName: '',
            contactEmail: 'ecesoc@bitmesra.ac.in',
            contactPhone: '',
            status: 'DRAFT',
            sheetAutoSync: true,
            sheetTabName: 'Registrations',
        };
    }

    return {
        id: String(raw.id),
        title: String(raw.title ?? ''),
        slug: String(raw.slug ?? ''),
        shortDescription: String(raw.shortDescription ?? ''),
        fullDescription: String(raw.fullDescription ?? ''),
        posterUrl: String(raw.posterUrl ?? ''),
        bannerUrl: String(raw.bannerUrl ?? ''),
        startDate: toDatetimeLocalValue(raw.startDate as string | Date),
        endDate: toDatetimeLocalValue(raw.endDate as string | Date),
        venue: String(raw.venue ?? ''),
        category: String(raw.category ?? 'Event'),
        registrationOpensAt: toDatetimeLocalValue(raw.registrationOpensAt as string | Date | null),
        registrationClosesAt: toDatetimeLocalValue(raw.registrationClosesAt as string | Date | null),
        maxCapacity: raw.maxCapacity ? String(raw.maxCapacity) : '',
        allowDuplicateEmail: Boolean(raw.allowDuplicateEmail),
        allowDuplicatePhone: Boolean(raw.allowDuplicatePhone),
        isFlagship: Boolean(raw.isFlagship),
        guidelines: String(raw.guidelines ?? ''),
        contactName: String(raw.contactName ?? ''),
        contactEmail: String(raw.contactEmail ?? ''),
        contactPhone: String(raw.contactPhone ?? ''),
        status: (raw.status as EventEditorData['status']) || 'DRAFT',
        sheetAutoSync: raw.sheetAutoSync !== false,
        sheetTabName: String(raw.sheetTabName ?? 'Registrations'),
    };
}

export function EventEditor({ initialData }: { initialData?: EventEditorData }) {
    const router = useRouter();
    const isEdit = Boolean(initialData?.id);
    const [form, setForm] = useState<EventEditorData>(() => initialData ?? buildInitialEditorState(null));
    const [slugTouched, setSlugTouched] = useState(isEdit);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [uploadingField, setUploadingField] = useState<'posterUrl' | 'bannerUrl' | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    const updateField = <K extends keyof EventEditorData>(key: K, value: EventEditorData[K]) => {
        setForm((prev) => {
            const next = { ...prev, [key]: value };
            if (key === 'title' && !slugTouched && !isEdit) {
                next.slug = slugifyEventTitle(String(value));
            }
            return next;
        });
        setError(null);
        setSavedMsg(null);
    };

    const handleUpload = async (field: 'posterUrl' | 'bannerUrl', file: File) => {
        setUploadingField(field);
        setError(null);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await fetch('/api/uploads?scope=admin', {
                method: 'POST',
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Upload failed.');
            updateField(field, json.url);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Upload failed.');
        } finally {
            setUploadingField(null);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSavedMsg(null);

        try {
            const payload = {
                ...form,
                startDate: new Date(form.startDate).toISOString(),
                endDate: new Date(form.endDate).toISOString(),
                registrationOpensAt: form.registrationOpensAt
                    ? new Date(form.registrationOpensAt).toISOString()
                    : null,
                registrationClosesAt: form.registrationClosesAt
                    ? new Date(form.registrationClosesAt).toISOString()
                    : null,
                maxCapacity: form.maxCapacity ? Number(form.maxCapacity) : null,
            };

            const url = isEdit ? `/api/admin/events/${form.id}` : '/api/admin/events';
            const method = isEdit ? 'PATCH' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'Could not save event.');
            }

            if (!isEdit) {
                router.push(`/admin/events/${json.event.id}`);
                router.refresh();
            } else {
                setSavedMsg('Event details saved.');
                router.refresh();
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Save failed.');
        } finally {
            setSaving(false);
        }
    };

    const handleDuplicate = async () => {
        if (!form.id) return;
        setSaving(true);
        try {
            const res = await fetch(`/api/admin/events/${form.id}/duplicate`, { method: 'POST' });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Failed to duplicate event.');
            router.push(`/admin/events/${json.event.id}`);
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Duplicate failed.');
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!form.id) return;
        setDeleting(true);
        try {
            const res = await fetch(`/api/admin/events/${form.id}`, { method: 'DELETE' });
            if (!res.ok) throw new Error('Failed to delete event.');
            router.push('/admin/events');
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed.');
            setDeleting(false);
        }
    };

    const inputCls =
        'w-full bg-[#161616] border border-white/10 rounded-2xl px-4 py-3 text-sm text-white placeholder:text-neutral-400/70 focus:border-[#2DD4BF]/60 focus:bg-[#1c1c1c] transition-colors';
    const labelCls = 'block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1.5';

    return (
        <div className="space-y-8">
            {isEdit && form.id && (
                <div className="flex flex-wrap items-center gap-3 p-4 rounded-2xl border border-white/10 bg-[#111]">
                    <Link
                        href={`/admin/events/${form.id}/form`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 text-[#2DD4BF] text-xs font-bold uppercase tracking-wider hover:bg-[#2DD4BF]/25 transition-colors"
                    >
                        <FormInput className="w-3.5 h-3.5" />
                        Form Builder
                    </Link>
                    <Link
                        href={`/admin/events/${form.id}/registrations`}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-white text-xs font-bold uppercase tracking-wider hover:border-[#2DD4BF]/40 transition-colors"
                    >
                        <Users className="w-3.5 h-3.5 text-[#2DD4BF]" />
                        Registrations &amp; Sheets
                    </Link>
                    <a
                        href="#google-sheets-sync"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#2DD4BF]/10 border border-[#2DD4BF]/30 text-[#2DD4BF] text-xs font-bold uppercase tracking-wider hover:bg-[#2DD4BF]/20 transition-colors"
                    >
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                        Connect Google Sheet ↓
                    </a>
                    {form.status !== 'DRAFT' && (
                        <Link
                            href={`/events/${form.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-neutral-200 text-xs font-bold uppercase tracking-wider hover:border-white/30 transition-colors"
                        >
                            <ExternalLink className="w-3.5 h-3.5" />
                            View Public Page
                        </Link>
                    )}
                    <button
                        type="button"
                        onClick={handleDuplicate}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-neutral-300 text-xs font-bold uppercase tracking-wider hover:text-white transition-colors cursor-pointer ml-auto"
                    >
                        <Copy className="w-3.5 h-3.5" />
                        Duplicate
                    </button>
                </div>
            )}

            {!isEdit && (
                <div className="p-4 rounded-2xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-xs text-neutral-200 flex items-center gap-3">
                    <FileSpreadsheet className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                    <span>
                        Fill in the basic event details below and click{' '}
                        <strong className="text-white">Create Event &amp; Open Builder</strong>. On the next screen,
                        you&apos;ll see the <strong className="text-[#2DD4BF]">Google Sheets Synchronization</strong>{' '}
                        panel and <strong className="text-white">Form Builder</strong> for this event.
                    </span>
                </div>
            )}

            <form onSubmit={handleSave} className="space-y-8">
                {/* Basic Details */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-5">
                    <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                        Basic Information
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label className={labelCls}>Event Title *</label>
                            <input
                                type="text"
                                required
                                value={form.title}
                                onChange={(e) => updateField('title', e.target.value)}
                                placeholder="Tech-A-Thon 2027"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>URL Slug *</label>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-mono text-neutral-400 shrink-0">/events/</span>
                                <input
                                    type="text"
                                    required
                                    value={form.slug}
                                    onChange={(e) => {
                                        setSlugTouched(true);
                                        updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                                    }}
                                    placeholder="tech-a-thon-2027"
                                    className={inputCls}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        <div>
                            <label className={labelCls}>Category</label>
                            <select
                                value={form.category}
                                onChange={(e) => updateField('category', e.target.value)}
                                className={inputCls}
                            >
                                {['Hackathon', 'Workshop', 'Competition', 'Seminar', 'Event'].map((cat) => (
                                    <option key={cat} value={cat} className="bg-[#111]">
                                        {cat}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelCls}>Venue *</label>
                            <input
                                type="text"
                                required
                                value={form.venue}
                                onChange={(e) => updateField('venue', e.target.value)}
                                placeholder="ECE Seminar Hall, BIT Mesra"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Event Status</label>
                            <select
                                value={form.status}
                                onChange={(e) => updateField('status', e.target.value as EventEditorData['status'])}
                                className={inputCls}
                            >
                                <option value="DRAFT" className="bg-[#111]">DRAFT (Hidden)</option>
                                <option value="PUBLISHED" className="bg-[#111]">PUBLISHED (Live)</option>
                                <option value="REGISTRATION_CLOSED" className="bg-[#111]">REGISTRATION_CLOSED</option>
                                <option value="COMPLETED" className="bg-[#111]">COMPLETED</option>
                                <option value="CANCELLED" className="bg-[#111]">CANCELLED</option>
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className={labelCls}>Short Description *</label>
                        <input
                            type="text"
                            required
                            maxLength={300}
                            value={form.shortDescription}
                            onChange={(e) => updateField('shortDescription', e.target.value)}
                            placeholder="One-line overview shown on event cards..."
                            className={inputCls}
                        />
                    </div>

                    <div>
                        <label className={labelCls}>Full Description *</label>
                        <textarea
                            required
                            rows={5}
                            value={form.fullDescription}
                            onChange={(e) => updateField('fullDescription', e.target.value)}
                            placeholder="Detailed overview, format, prizes, and speaker details..."
                            className={inputCls}
                        />
                    </div>

                    <div>
                        <label className={labelCls}>Guidelines &amp; Rules (Optional)</label>
                        <textarea
                            rows={4}
                            value={form.guidelines}
                            onChange={(e) => updateField('guidelines', e.target.value)}
                            placeholder="Eligibility rules, submission requirements, team size rules..."
                            className={inputCls}
                        />
                    </div>
                </section>

                {/* Media Uploads */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-5">
                    <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                        Poster &amp; Banner
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {(['posterUrl', 'bannerUrl'] as const).map((field) => {
                            const label = field === 'posterUrl' ? 'Event Poster (4:5 recommended)' : 'Event Banner (16:9 recommended)';
                            const url = form[field];
                            return (
                                <div key={field} className="space-y-3">
                                    <label className={labelCls}>{label}</label>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={url}
                                            onChange={(e) => updateField(field, e.target.value)}
                                            placeholder="/api/assets/... or https://..."
                                            className={inputCls}
                                        />
                                        <label className="shrink-0 inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-white/15 bg-white/5 hover:border-[#2DD4BF]/60 text-xs font-bold uppercase tracking-wider text-white cursor-pointer">
                                            {uploadingField === field ? (
                                                <Loader2 className="w-4 h-4 animate-spin text-[#2DD4BF]" />
                                            ) : (
                                                <Upload className="w-4 h-4 text-[#2DD4BF]" />
                                            )}
                                            Upload
                                            <input
                                                type="file"
                                                accept="image/jpeg,image/png,image/webp"
                                                className="hidden"
                                                onChange={(e) => {
                                                    const f = e.target.files?.[0];
                                                    if (f) handleUpload(field, f);
                                                }}
                                            />
                                        </label>
                                    </div>
                                    {url && (
                                        <div className="relative h-40 w-full rounded-2xl overflow-hidden border border-white/10 shimmer-surface">
                                            <Image src={url} alt={label} fill className="object-contain" sizes="400px" />
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </section>

                {/* Schedule, Capacity & Contact */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-5">
                    <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                        Schedule, Registration Rules &amp; Contact
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        <div>
                            <label className={labelCls}>Start Date &amp; Time *</label>
                            <input
                                type="datetime-local"
                                required
                                value={form.startDate}
                                onChange={(e) => updateField('startDate', e.target.value)}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>End Date &amp; Time *</label>
                            <input
                                type="datetime-local"
                                required
                                value={form.endDate}
                                onChange={(e) => updateField('endDate', e.target.value)}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Registration Opens</label>
                            <input
                                type="datetime-local"
                                value={form.registrationOpensAt}
                                onChange={(e) => updateField('registrationOpensAt', e.target.value)}
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Registration Deadline</label>
                            <input
                                type="datetime-local"
                                value={form.registrationClosesAt}
                                onChange={(e) => updateField('registrationClosesAt', e.target.value)}
                                className={inputCls}
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-5 items-end">
                        <div>
                            <label className={labelCls}>Max Capacity (Blank = Unlimited)</label>
                            <input
                                type="number"
                                min={1}
                                value={form.maxCapacity}
                                onChange={(e) => updateField('maxCapacity', e.target.value)}
                                placeholder="e.g. 200"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Contact Name</label>
                            <input
                                type="text"
                                value={form.contactName}
                                onChange={(e) => updateField('contactName', e.target.value)}
                                placeholder="Event Lead Name"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Contact Email</label>
                            <input
                                type="email"
                                value={form.contactEmail}
                                onChange={(e) => updateField('contactEmail', e.target.value)}
                                placeholder="ecesoc@bitmesra.ac.in"
                                className={inputCls}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Contact Phone</label>
                            <input
                                type="tel"
                                value={form.contactPhone}
                                onChange={(e) => updateField('contactPhone', e.target.value)}
                                placeholder="+91 9876543210"
                                className={inputCls}
                            />
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-6 pt-2">
                        <label className="inline-flex items-center gap-2.5 text-sm text-neutral-300 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.allowDuplicateEmail}
                                onChange={(e) => updateField('allowDuplicateEmail', e.target.checked)}
                                className="accent-[#2DD4BF]"
                            />
                            Allow duplicate email registrations
                        </label>
                        <label className="inline-flex items-center gap-2.5 text-sm text-neutral-300 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.allowDuplicatePhone}
                                onChange={(e) => updateField('allowDuplicatePhone', e.target.checked)}
                                className="accent-[#2DD4BF]"
                            />
                            Allow duplicate phone registrations
                        </label>
                        <label className="inline-flex items-center gap-2.5 text-sm text-neutral-300 cursor-pointer">
                            <input
                                type="checkbox"
                                checked={form.sheetAutoSync}
                                onChange={(e) => updateField('sheetAutoSync', e.target.checked)}
                                className="accent-[#2DD4BF]"
                            />
                            <span className="inline-flex items-center gap-1.5">
                                <FileSpreadsheet className="w-4 h-4 text-[#2DD4BF]" />
                                Auto-sync registrations to Google Sheets
                            </span>
                        </label>
                    </div>
                </section>

                {error && (
                    <div role="alert" className="p-4 rounded-2xl border border-red-400/30 bg-red-500/10 text-red-300 text-sm">
                        {error}
                    </div>
                )}

                {savedMsg && (
                    <div role="status" className="p-4 rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF] text-sm font-medium">
                        {savedMsg}
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-4">
                    {isEdit && (
                        <div>
                            {!confirmDelete ? (
                                <button
                                    type="button"
                                    onClick={() => setConfirmDelete(true)}
                                    className="inline-flex items-center gap-2 px-5 py-3 rounded-full border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
                                >
                                    <Trash2 className="w-4 h-4" />
                                    Delete Event
                                </button>
                            ) : (
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        disabled={deleting}
                                        onClick={handleDelete}
                                        className="px-5 py-3 rounded-full bg-red-500 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
                                    >
                                        {deleting ? 'Deleting...' : 'Confirm Delete'}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(false)}
                                        className="px-4 py-3 rounded-full bg-white/10 text-neutral-300 text-xs font-bold uppercase tracking-wider cursor-pointer"
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>
                    )}

                    <button
                        type="submit"
                        disabled={saving}
                        className="ml-auto inline-flex items-center gap-2 px-8 py-4 rounded-full bg-white text-[#080808] font-black uppercase tracking-widest text-xs hover:bg-[#2DD4BF] hover:shadow-[0_0_25px_rgba(45,212,191,0.45)] transition-all cursor-pointer disabled:opacity-60"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        {isEdit ? 'Save Changes' : 'Create Event & Open Builder'}
                    </button>
                </div>
            </form>
        </div>
    );
}
