'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
    AlertTriangle,
    CheckCircle2,
    ExternalLink,
    Eye,
    FileText,
    FileUp,
    Loader2,
    Pencil,
    Save,
    Trash2,
    Upload,
} from 'lucide-react';
import { BlogProse } from '@/modules/blogs/components/blog-prose';
import { slugifyBlogTitle } from '@/modules/blogs/lib/blog-schema';

export interface BlogEditorData {
    id?: string;
    title: string;
    slug: string;
    publishedAt: string; // YYYY-MM-DD
    excerpt: string;
    content: string;
    imageUrl: string;
    pdfUrl: string;
    tagsText: string;
    contributorsText: string;
    status: 'DRAFT' | 'PUBLISHED';
    isFeaturedHome: boolean;
}

function toDateInputValue(iso?: string | Date | null): string {
    const d = iso ? (typeof iso === 'string' ? new Date(iso) : iso) : new Date();
    if (Number.isNaN(d.getTime())) return new Date().toISOString().slice(0, 10);
    const offset = d.getTimezoneOffset();
    const local = new Date(d.getTime() - offset * 60000);
    return local.toISOString().slice(0, 10);
}

export function buildInitialBlogEditorState(raw?: Record<string, unknown> | null): BlogEditorData {
    if (!raw) {
        return {
            title: '',
            slug: '',
            publishedAt: toDateInputValue(new Date()),
            excerpt: '',
            content: '',
            imageUrl: '',
            pdfUrl: '',
            tagsText: 'Friday Fact',
            contributorsText: '',
            status: 'PUBLISHED',
            isFeaturedHome: true,
        };
    }

    const tags = Array.isArray(raw.tags) ? (raw.tags as string[]) : [];
    const contributors = Array.isArray(raw.contributors) ? (raw.contributors as string[]) : [];

    return {
        id: String(raw.id),
        title: String(raw.title ?? ''),
        slug: String(raw.slug ?? ''),
        publishedAt: toDateInputValue(raw.publishedAt as string | Date),
        excerpt: String(raw.excerpt ?? ''),
        content: String(raw.content ?? ''),
        imageUrl: String(raw.imageUrl ?? ''),
        pdfUrl: String(raw.pdfUrl ?? ''),
        tagsText: tags.join(', '),
        contributorsText: contributors.join(', '),
        status: (raw.status as BlogEditorData['status']) || 'DRAFT',
        isFeaturedHome: raw.isFeaturedHome === undefined ? true : Boolean(raw.isFeaturedHome),
    };
}

export function BlogEditor({ initialData }: { initialData?: BlogEditorData }) {
    const router = useRouter();
    const isEdit = Boolean(initialData?.id);
    const [form, setForm] = useState<BlogEditorData>(initialData || buildInitialBlogEditorState());
    const [slugTouched, setSlugTouched] = useState(isEdit);
    const [previewMode, setPreviewMode] = useState(false);
    const [uploadingCover, setUploadingCover] = useState(false);
    const [parsingPdf, setParsingPdf] = useState(false);
    const [pdfNotice, setPdfNotice] = useState<string | null>(null);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [savedMsg, setSavedMsg] = useState<string | null>(null);

    const updateField = <K extends keyof BlogEditorData>(key: K, value: BlogEditorData[K]) => {
        setForm((prev) => {
            const next = { ...prev, [key]: value };
            if (key === 'title' && !slugTouched) {
                next.slug = slugifyBlogTitle(String(value));
            }
            return next;
        });
        setError(null);
        setSavedMsg(null);
    };

    const handlePdfConvert = async (file: File) => {
        setParsingPdf(true);
        setError(null);
        setPdfNotice(null);
        setSavedMsg(null);

        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await fetch('/api/admin/blogs/parse-pdf', {
                method: 'POST',
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not parse PDF.');

            setForm((prev) => {
                const nextTitle = prev.title.trim() ? prev.title : String(json.title || '');
                return {
                    ...prev,
                    title: nextTitle,
                    slug: !slugTouched && nextTitle ? slugifyBlogTitle(nextTitle) : prev.slug,
                    excerpt: prev.excerpt.trim() ? prev.excerpt : String(json.excerpt || ''),
                    content: String(json.markdown || prev.content),
                    pdfUrl: String(json.pdfUrl || prev.pdfUrl),
                };
            });

            if (json.warning) {
                setPdfNotice(json.warning);
            } else {
                setPdfNotice(
                    `Converted ${json.filename} (${json.pageCount} page${json.pageCount === 1 ? '' : 's'}) into Markdown. Review and add a cover image before publishing.`
                );
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'PDF conversion failed.');
        } finally {
            setParsingPdf(false);
        }
    };

    const handleCoverUpload = async (file: File) => {
        setUploadingCover(true);
        setError(null);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await fetch('/api/uploads?scope=admin', {
                method: 'POST',
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Cover image upload failed.');
            updateField('imageUrl', json.url);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Cover image upload failed.');
        } finally {
            setUploadingCover(false);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setError(null);
        setSavedMsg(null);

        try {
            const tags = form.tagsText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);
            const contributors = form.contributorsText
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);

            const payload = {
                title: form.title,
                slug: form.slug,
                publishedAt: new Date(`${form.publishedAt}T12:00:00.000Z`).toISOString(),
                excerpt: form.excerpt,
                content: form.content,
                imageUrl: form.imageUrl || null,
                pdfUrl: form.pdfUrl || null,
                tags,
                contributors,
                status: form.status,
                isFeaturedHome: form.isFeaturedHome,
            };

            const url = isEdit ? `/api/admin/blogs/${form.id}` : '/api/admin/blogs';
            const method = isEdit ? 'PATCH' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not save blog post.');

            if (!isEdit) {
                router.push(`/admin/blogs/${json.post.id}`);
                router.refresh();
            } else {
                setSavedMsg('Friday Fact / Blog saved and sorted on public pages.');
                router.refresh();
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Save failed.');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!form.id) return;
        setDeleting(true);
        setError(null);
        try {
            const res = await fetch(`/api/admin/blogs/${form.id}`, { method: 'DELETE' });
            const json = await res.json();
            if (!res.ok) throw new Error(json.error || 'Could not delete post.');
            router.push('/admin/blogs');
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Delete failed.');
            setDeleting(false);
        }
    };

    const inputCls =
        'w-full bg-[#161616] border border-white/10 rounded-xl px-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60 transition-colors';
    const labelCls = 'block text-xs font-bold uppercase tracking-wider text-neutral-300 mb-1.5';

    return (
        <div className="space-y-8">
            {isEdit && form.status === 'PUBLISHED' && (
                <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10">
                    <span className="text-xs font-bold text-[#2DD4BF]">
                        Live at <code className="font-mono">/blogs/{form.slug}</code> (automatically sorted by date)
                    </span>
                    <Link
                        href={`/blogs/${form.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-[#080808] text-xs font-black uppercase tracking-wider hover:bg-[#2DD4BF] transition-colors"
                    >
                        <ExternalLink className="w-3.5 h-3.5" />
                        View Live Post
                    </Link>
                </div>
            )}

            {/* Quick PDF Import */}
            <section className="rounded-3xl border border-[#2DD4BF]/25 bg-[#111]/90 p-6 sm:p-8 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-2xl bg-[#2DD4BF]/15 border border-[#2DD4BF]/30 flex items-center justify-center text-[#2DD4BF]">
                            <FileUp className="w-5 h-5" />
                        </div>
                        <div>
                            <h2 className="text-base sm:text-lg font-black uppercase tracking-wider text-white font-headline">
                                Import From Friday Fact PDF
                            </h2>
                            <p className="text-xs text-neutral-400">
                                Upload a `.pdf` (max 4 MB) to auto-convert its text into formatted Markdown and attach the PDF.
                            </p>
                        </div>
                    </div>

                    <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#2DD4BF] text-[#080808] font-black uppercase tracking-wider text-xs hover:bg-white transition-colors cursor-pointer">
                        {parsingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                        <span>{parsingPdf ? 'Converting PDF...' : 'Upload PDF & Convert'}</span>
                        <input
                            type="file"
                            accept="application/pdf,.pdf"
                            disabled={parsingPdf}
                            className="hidden"
                            onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) handlePdfConvert(file);
                                e.target.value = '';
                            }}
                        />
                    </label>
                </div>

                {pdfNotice && (
                    <div className="p-3.5 rounded-xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF] text-xs flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{pdfNotice}</span>
                    </div>
                )}
            </section>

            <form onSubmit={handleSave} className="space-y-8">
                {/* Post Metadata */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-5">
                    <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                        Article Metadata
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        <div>
                            <label htmlFor="blog-title" className={labelCls}>Title *</label>
                            <input
                                id="blog-title"
                                type="text"
                                required
                                value={form.title}
                                onChange={(e) => updateField('title', e.target.value)}
                                placeholder="e.g., Neuromorphic Chips: Computing Like the Brain"
                                className={inputCls}
                            />
                        </div>

                        <div>
                            <label htmlFor="blog-slug" className={labelCls}>URL Slug *</label>
                            <div className="flex items-center gap-2">
                                <span className="text-xs font-mono text-neutral-400 shrink-0">/blogs/</span>
                                <input
                                    id="blog-slug"
                                    type="text"
                                    required
                                    value={form.slug}
                                    onChange={(e) => {
                                        setSlugTouched(true);
                                        updateField('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                                    }}
                                    placeholder="neuromorphic-chips-friday-fact"
                                    className={inputCls}
                                />
                            </div>
                        </div>

                        <div>
                            <label htmlFor="blog-date" className={labelCls}>
                                Publish Date * (Latest Date Appears First)
                            </label>
                            <input
                                id="blog-date"
                                type="date"
                                required
                                value={form.publishedAt}
                                onChange={(e) => updateField('publishedAt', e.target.value)}
                                className={inputCls}
                            />
                        </div>

                        <div>
                            <label htmlFor="blog-status" className={labelCls}>Status</label>
                            <select
                                id="blog-status"
                                value={form.status}
                                onChange={(e) => updateField('status', e.target.value as 'DRAFT' | 'PUBLISHED')}
                                className={inputCls}
                            >
                                <option value="PUBLISHED">PUBLISHED (Live on /blogs & Home)</option>
                                <option value="DRAFT">DRAFT (Hidden from visitors)</option>
                            </select>
                        </div>

                        <div>
                            <label htmlFor="blog-tags" className={labelCls}>Tags (Comma-separated)</label>
                            <input
                                id="blog-tags"
                                type="text"
                                value={form.tagsText}
                                onChange={(e) => updateField('tagsText', e.target.value)}
                                placeholder="Friday Fact, VLSI, Hardware, AI"
                                className={inputCls}
                            />
                        </div>

                        <div>
                            <label htmlFor="blog-contributors" className={labelCls}>Contributors (Comma-separated)</label>
                            <input
                                id="blog-contributors"
                                type="text"
                                value={form.contributorsText}
                                onChange={(e) => updateField('contributorsText', e.target.value)}
                                placeholder="Priya Sharma, Karan Verma"
                                className={inputCls}
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor="blog-excerpt" className={labelCls}>Short Excerpt * (Shown on Blog Cards)</label>
                        <textarea
                            id="blog-excerpt"
                            required
                            rows={2}
                            value={form.excerpt}
                            onChange={(e) => updateField('excerpt', e.target.value)}
                            placeholder="1-2 sentence summary shown on the Blogs card and Home page..."
                            className={inputCls}
                        />
                    </div>

                    {/* Cover Image & Optional PDF Link */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                        <div className="space-y-3">
                            <label htmlFor="blog-image" className={labelCls}>Cover Image URL or Upload</label>
                            <div className="flex gap-2">
                                <input
                                    id="blog-image"
                                    type="text"
                                    value={form.imageUrl}
                                    onChange={(e) => updateField('imageUrl', e.target.value)}
                                    placeholder="/blogs/... or /api/assets/..."
                                    className={inputCls}
                                />
                                <label className="inline-flex items-center gap-2 px-4 py-3 rounded-xl border border-white/15 bg-white/5 hover:border-[#2DD4BF]/50 text-xs font-bold uppercase tracking-wider text-white cursor-pointer shrink-0">
                                    {uploadingCover ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4 text-[#2DD4BF]" />}
                                    <span>Upload</span>
                                    <input
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file) handleCoverUpload(file);
                                            e.target.value = '';
                                        }}
                                    />
                                </label>
                            </div>
                            {form.imageUrl && (
                                <div className="relative w-32 aspect-square rounded-2xl overflow-hidden border border-white/10 bg-[#161616]">
                                    <Image src={form.imageUrl} alt="Cover preview" fill className="object-cover" />
                                </div>
                            )}
                        </div>

                        <div className="space-y-3">
                            <label htmlFor="blog-pdf" className={labelCls}>Attached Original PDF (Optional)</label>
                            <input
                                id="blog-pdf"
                                type="text"
                                value={form.pdfUrl}
                                onChange={(e) => updateField('pdfUrl', e.target.value)}
                                placeholder="Auto-filled when you convert a PDF above"
                                className={inputCls}
                            />
                            {form.pdfUrl && (
                                <div className="flex items-center justify-between gap-2 p-3 rounded-xl border border-white/10 bg-[#161616] text-xs text-neutral-300">
                                    <span className="inline-flex items-center gap-2 truncate">
                                        <FileText className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                                        PDF attached for visitors to download
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => updateField('pdfUrl', '')}
                                        className="text-red-400 hover:text-red-300 font-bold uppercase text-[10px] cursor-pointer"
                                    >
                                        Clear
                                    </button>
                                </div>
                            )}

                            <label className="inline-flex items-center gap-2.5 text-sm text-neutral-300 pt-2 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={form.isFeaturedHome}
                                    onChange={(e) => updateField('isFeaturedHome', e.target.checked)}
                                    className="accent-[#2DD4BF]"
                                />
                                Feature in Home Page Latest Blogs fan
                            </label>
                        </div>
                    </div>
                </section>

                {/* Markdown Content + Preview */}
                <section className="rounded-3xl border border-white/10 bg-[#111]/90 p-6 sm:p-8 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-black uppercase tracking-wider text-white font-headline">
                                Article Content (Markdown) *
                            </h2>
                            <p className="text-xs text-neutral-400">
                                Supports headings (<code className="font-mono">## Section</code>), bullet lists, tables, and blockquotes.
                            </p>
                        </div>

                        <div className="inline-flex rounded-full border border-white/10 bg-[#161616] p-1">
                            <button
                                type="button"
                                onClick={() => setPreviewMode(false)}
                                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                                    !previewMode ? 'bg-[#2DD4BF] text-[#080808]' : 'text-neutral-300 hover:text-white'
                                }`}
                            >
                                <Pencil className="w-3.5 h-3.5" />
                                Write
                            </button>
                            <button
                                type="button"
                                onClick={() => setPreviewMode(true)}
                                className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer ${
                                    previewMode ? 'bg-[#2DD4BF] text-[#080808]' : 'text-neutral-300 hover:text-white'
                                }`}
                            >
                                <Eye className="w-3.5 h-3.5" />
                                Preview
                            </button>
                        </div>
                    </div>

                    {!previewMode ? (
                        <textarea
                            required
                            rows={16}
                            value={form.content}
                            onChange={(e) => updateField('content', e.target.value)}
                            placeholder={'## Introduction\nWrite or convert a PDF above to populate structured Markdown...'}
                            className={`${inputCls} font-mono text-xs leading-relaxed`}
                        />
                    ) : (
                        <div className="rounded-2xl border border-white/10 bg-[#080808] p-6 sm:p-8 max-h-[600px] overflow-y-auto">
                            {form.content.trim() ? (
                                <BlogProse content={form.content} />
                            ) : (
                                <p className="text-sm text-neutral-500">Nothing to preview yet.</p>
                            )}
                        </div>
                    )}
                </section>

                {error && (
                    <div role="alert" className="p-4 rounded-2xl border border-red-400/30 bg-red-500/10 text-red-300 text-sm flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {savedMsg && (
                    <div role="status" className="p-4 rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF] text-sm font-medium flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>{savedMsg}</span>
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
                                    Delete Post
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
                        {isEdit ? 'Save Changes' : 'Save Friday Fact'}
                    </button>
                </div>
            </form>
        </div>
    );
}
