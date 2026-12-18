'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, Copy, Loader2, Plus, Trash2, Upload, FileText, AlertCircle } from 'lucide-react';
import {
    type FormFieldDefinition,
    type TeamMemberEntry,
    isFieldVisible,
} from '../lib/form-schema';

interface RegistrationReceipt {
    id: string;
    registrationCode: string;
    participantName: string;
    participantEmail: string;
    registeredAt: string;
    status: string;
}

interface DynamicRegistrationFormProps {
    slug: string;
    eventTitle: string;
    fields: FormFieldDefinition[];
    previewOnly?: boolean;
}

export function DynamicRegistrationForm({
    slug,
    eventTitle,
    fields,
    previewOnly = false,
}: DynamicRegistrationFormProps) {
    const [values, setValues] = useState<Record<string, unknown>>(() => {
        const init: Record<string, unknown> = {};
        for (const f of fields) {
            if (f.type === 'checkbox') init[f.key] = [];
            else if (f.type === 'team_members') {
                const initialCount = f.validation?.minTeamMembers ?? (f.required ? 1 : 0);
                init[f.key] = Array.from({ length: initialCount }, () => ({
                    name: '',
                    email: '',
                    phone: '',
                    rollNumber: '',
                }));
            } else {
                init[f.key] = '';
            }
        }
        return init;
    });

    const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
    const [uploadingKey, setUploadingKey] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState<string | null>(null);
    const [receipt, setReceipt] = useState<RegistrationReceipt | null>(null);
    const [copiedCode, setCopiedCode] = useState(false);

    const setFieldValue = (key: string, val: unknown) => {
        setValues((prev) => ({ ...prev, [key]: val }));
        if (fieldErrors[key]) {
            setFieldErrors((prev) => {
                const next = { ...prev };
                delete next[key];
                return next;
            });
        }
        if (submitError) setSubmitError(null);
    };

    const handleFileUpload = async (fieldKey: string, file: File) => {
        if (previewOnly) {
            setFieldValue(fieldKey, {
                url: '#preview',
                filename: file.name,
                sizeBytes: file.size,
            });
            return;
        }
        setUploadingKey(fieldKey);
        setSubmitError(null);
        try {
            const fd = new FormData();
            fd.append('file', file);
            const res = await fetch('/api/uploads?scope=registration', {
                method: 'POST',
                body: fd,
            });
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'File upload failed.');
            }
            setFieldValue(fieldKey, {
                url: json.url,
                filename: json.filename,
                sizeBytes: json.sizeBytes,
            });
        } catch (err) {
            setFieldErrors((prev) => ({
                ...prev,
                [fieldKey]: err instanceof Error ? err.message : 'File upload failed.',
            }));
        } finally {
            setUploadingKey(null);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (previewOnly) {
            setReceipt({
                id: 'preview',
                registrationCode: 'ECESOC-PREVIEW-001',
                participantName: String(values.full_name || 'Preview Participant'),
                participantEmail: String(values.email || 'preview@bitmesra.ac.in'),
                registeredAt: new Date().toISOString(),
                status: 'CONFIRMED',
            });
            return;
        }

        setSubmitting(true);
        setSubmitError(null);
        setFieldErrors({});

        try {
            const res = await fetch(`/api/events/${slug}/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(values),
            });
            const json = await res.json();
            if (!res.ok) {
                if (json.fieldErrors) setFieldErrors(json.fieldErrors);
                setSubmitError(json.error || 'Could not complete registration.');
                return;
            }
            setReceipt(json.registration);
        } catch {
            setSubmitError('Network error while submitting registration. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (receipt) {
        return (
            <motion.div
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-3xl border border-[#2DD4BF]/40 bg-[#0e1514] p-8 md:p-10 text-center space-y-6 shadow-[0_20px_60px_-20px_rgba(45,212,191,0.3)]"
            >
                <div className="mx-auto w-14 h-14 rounded-full bg-[#2DD4BF]/15 border border-[#2DD4BF]/40 flex items-center justify-center text-[#2DD4BF]">
                    <Check className="w-7 h-7" strokeWidth={2.8} />
                </div>
                <div className="space-y-2">
                    <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#2DD4BF]">
                        Registration Confirmed
                    </span>
                    <h3 className="text-2xl md:text-3xl font-black text-white font-headline">
                        You&apos;re registered for {eventTitle}
                    </h3>
                    <p className="text-sm text-neutral-300 max-w-md mx-auto">
                        Save your Registration ID below for check-in and event updates.
                    </p>
                </div>

                <div className="inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-black/50 border border-white/10">
                    <span className="font-mono text-base md:text-lg font-bold text-[#2DD4BF] tracking-wider">
                        {receipt.registrationCode}
                    </span>
                    <button
                        type="button"
                        aria-label="Copy registration ID"
                        onClick={() => {
                            navigator.clipboard?.writeText(receipt.registrationCode);
                            setCopiedCode(true);
                            setTimeout(() => setCopiedCode(false), 1800);
                        }}
                        className="p-2 rounded-lg bg-white/5 hover:bg-white/10 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                    >
                        {copiedCode ? <Check className="w-4 h-4 text-[#2DD4BF]" /> : <Copy className="w-4 h-4" />}
                    </button>
                </div>

                <div className="text-xs text-neutral-400 space-y-1">
                    <p>Participant: <span className="text-neutral-200 font-medium">{receipt.participantName}</span></p>
                    <p>Email: <span className="text-neutral-200 font-medium">{receipt.participantEmail}</span></p>
                </div>

                {previewOnly && (
                    <button
                        type="button"
                        onClick={() => setReceipt(null)}
                        className="px-6 py-2.5 rounded-full bg-white/10 text-white text-xs font-bold uppercase tracking-wider hover:bg-white/20 transition-colors cursor-pointer"
                    >
                        Reset Preview Form
                    </button>
                )}
            </motion.div>
        );
    }

    const inputClass = (hasError?: string) =>
        `w-full bg-[#161616] border rounded-2xl px-4 py-3 text-sm text-white placeholder:text-neutral-400/75 transition-colors ${
            hasError ? 'border-red-400/70 focus:border-red-400' : 'border-white/10 focus:border-[#2DD4BF]/60 focus:bg-[#1c1c1c]'
        }`;

    return (
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
            <AnimatePresence initial={false}>
                {fields.map((field) => {
                    if (!isFieldVisible(field, values)) return null;
                    const err = fieldErrors[field.key];
                    const val = values[field.key];

                    return (
                        <motion.div
                            key={field.id}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2 }}
                            className="space-y-2"
                        >
                            <div className="flex items-baseline justify-between gap-2">
                                <label
                                    htmlFor={`reg-${field.key}`}
                                    className="text-xs font-bold uppercase tracking-wider text-neutral-200"
                                >
                                    {field.label}{' '}
                                    {field.required ? (
                                        <span className="text-[#2DD4BF]">*</span>
                                    ) : (
                                        <span className="text-neutral-400 font-normal lowercase">(optional)</span>
                                    )}
                                </label>
                            </div>

                            {field.helpText && (
                                <p className="text-xs text-neutral-400 leading-relaxed">{field.helpText}</p>
                            )}

                            {['short_text', 'email', 'phone', 'number', 'date'].includes(field.type) && (
                                <input
                                    id={`reg-${field.key}`}
                                    type={
                                        field.type === 'email'
                                            ? 'email'
                                            : field.type === 'phone'
                                              ? 'tel'
                                              : field.type === 'number'
                                                ? 'number'
                                                : field.type === 'date'
                                                  ? 'date'
                                                  : 'text'
                                    }
                                    value={String(val ?? '')}
                                    onChange={(e) => setFieldValue(field.key, e.target.value)}
                                    placeholder={field.placeholder || ''}
                                    required={field.required}
                                    aria-invalid={!!err}
                                    className={inputClass(err)}
                                />
                            )}

                            {field.type === 'long_text' && (
                                <textarea
                                    id={`reg-${field.key}`}
                                    rows={4}
                                    value={String(val ?? '')}
                                    onChange={(e) => setFieldValue(field.key, e.target.value)}
                                    placeholder={field.placeholder || ''}
                                    required={field.required}
                                    aria-invalid={!!err}
                                    className={inputClass(err)}
                                />
                            )}

                            {field.type === 'dropdown' && (
                                <select
                                    id={`reg-${field.key}`}
                                    value={String(val ?? '')}
                                    onChange={(e) => setFieldValue(field.key, e.target.value)}
                                    required={field.required}
                                    aria-invalid={!!err}
                                    className={inputClass(err)}
                                >
                                    <option value="">{field.placeholder || 'Select an option...'}</option>
                                    {field.options.map((opt) => (
                                        <option key={opt} value={opt} className="bg-[#111]">
                                            {opt}
                                        </option>
                                    ))}
                                </select>
                            )}

                            {field.type === 'radio' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                    {field.options.map((opt) => {
                                        const selected = val === opt;
                                        return (
                                            <label
                                                key={opt}
                                                className={`flex items-center gap-3 px-4 py-3 rounded-2xl border cursor-pointer transition-colors text-sm ${
                                                    selected
                                                        ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/10 text-white font-semibold'
                                                        : 'border-white/10 bg-[#161616] text-neutral-300 hover:border-white/25'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name={`reg-${field.key}`}
                                                    value={opt}
                                                    checked={selected}
                                                    onChange={() => setFieldValue(field.key, opt)}
                                                    className="accent-[#2DD4BF]"
                                                />
                                                <span>{opt}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}

                            {field.type === 'yes_no' && (
                                <div className="flex gap-3 pt-1">
                                    {['Yes', 'No'].map((opt) => {
                                        const selected = val === opt;
                                        return (
                                            <button
                                                key={opt}
                                                type="button"
                                                onClick={() => setFieldValue(field.key, opt)}
                                                className={`px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                                                    selected
                                                        ? 'bg-[#2DD4BF] text-[#080808] border-[#2DD4BF]'
                                                        : 'bg-[#161616] text-neutral-300 border-white/10 hover:border-white/30'
                                                }`}
                                            >
                                                {opt}
                                            </button>
                                        );
                                    })}
                                </div>
                            )}

                            {field.type === 'checkbox' && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                                    {field.options.map((opt) => {
                                        const selectedArr = Array.isArray(val) ? (val as string[]) : [];
                                        const checked = selectedArr.includes(opt);
                                        return (
                                            <label
                                                key={opt}
                                                className={`flex items-center gap-3 px-4 py-3 rounded-2xl border cursor-pointer transition-colors text-sm ${
                                                    checked
                                                        ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/10 text-white font-semibold'
                                                        : 'border-white/10 bg-[#161616] text-neutral-300 hover:border-white/25'
                                                }`}
                                            >
                                                <input
                                                    type="checkbox"
                                                    checked={checked}
                                                    onChange={(e) => {
                                                        const next = e.target.checked
                                                            ? [...selectedArr, opt]
                                                            : selectedArr.filter((i) => i !== opt);
                                                        setFieldValue(field.key, next);
                                                    }}
                                                    className="accent-[#2DD4BF]"
                                                />
                                                <span>{opt}</span>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}

                            {field.type === 'file_upload' && (
                                <div className="space-y-2">
                                    <label
                                        htmlFor={`reg-${field.key}`}
                                        className="flex items-center justify-between gap-4 px-4 py-3.5 rounded-2xl border border-dashed border-white/20 bg-[#161616] hover:border-[#2DD4BF]/60 transition-colors cursor-pointer"
                                    >
                                        <span className="flex items-center gap-3 text-sm text-neutral-300 truncate">
                                            {uploadingKey === field.key ? (
                                                <Loader2 className="w-4 h-4 animate-spin text-[#2DD4BF] shrink-0" />
                                            ) : val && typeof val === 'object' && 'filename' in val ? (
                                                <FileText className="w-4 h-4 text-[#2DD4BF] shrink-0" />
                                            ) : (
                                                <Upload className="w-4 h-4 text-neutral-400 shrink-0" />
                                            )}
                                            <span className="truncate">
                                                {uploadingKey === field.key
                                                    ? 'Uploading file...'
                                                    : val && typeof val === 'object' && 'filename' in val
                                                      ? String((val as { filename: string }).filename)
                                                      : field.placeholder || 'Choose JPG, PNG, WEBP, or PDF (max 4 MB)'}
                                            </span>
                                        </span>
                                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#2DD4BF] shrink-0">
                                            Browse
                                        </span>
                                        <input
                                            id={`reg-${field.key}`}
                                            type="file"
                                            accept=".jpg,.jpeg,.png,.webp,.pdf"
                                            className="hidden"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0];
                                                if (f) handleFileUpload(field.key, f);
                                            }}
                                        />
                                    </label>
                                </div>
                            )}

                            {field.type === 'team_members' && (
                                <div className="space-y-3 pt-1">
                                    {((Array.isArray(val) ? val : []) as TeamMemberEntry[]).map((member, mIdx) => {
                                        const members = (Array.isArray(val) ? val : []) as TeamMemberEntry[];
                                        const minMembers = field.validation?.minTeamMembers ?? (field.required ? 1 : 0);
                                        return (
                                            <div
                                                key={mIdx}
                                                className="p-4 rounded-2xl border border-white/10 bg-[#141414] space-y-3"
                                            >
                                                <div className="flex items-center justify-between">
                                                    <span className="text-xs font-mono uppercase tracking-wider text-[#2DD4BF]">
                                                        Team Member #{mIdx + 1}
                                                    </span>
                                                    {members.length > minMembers && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setFieldValue(
                                                                    field.key,
                                                                    members.filter((_, idx) => idx !== mIdx)
                                                                );
                                                            }}
                                                            className="p-1.5 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                                            aria-label={`Remove team member ${mIdx + 1}`}
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                                    <input
                                                        type="text"
                                                        placeholder="Member Name *"
                                                        value={member.name}
                                                        onChange={(e) => {
                                                            const next = [...members];
                                                            next[mIdx] = { ...member, name: e.target.value };
                                                            setFieldValue(field.key, next);
                                                        }}
                                                        className={inputClass()}
                                                    />
                                                    <input
                                                        type="email"
                                                        placeholder="Member Email *"
                                                        value={member.email}
                                                        onChange={(e) => {
                                                            const next = [...members];
                                                            next[mIdx] = { ...member, email: e.target.value };
                                                            setFieldValue(field.key, next);
                                                        }}
                                                        className={inputClass()}
                                                    />
                                                    <input
                                                        type="tel"
                                                        placeholder="Phone (optional)"
                                                        value={member.phone || ''}
                                                        onChange={(e) => {
                                                            const next = [...members];
                                                            next[mIdx] = { ...member, phone: e.target.value };
                                                            setFieldValue(field.key, next);
                                                        }}
                                                        className={inputClass()}
                                                    />
                                                    <input
                                                        type="text"
                                                        placeholder="Roll Number (optional)"
                                                        value={member.rollNumber || ''}
                                                        onChange={(e) => {
                                                            const next = [...members];
                                                            next[mIdx] = { ...member, rollNumber: e.target.value };
                                                            setFieldValue(field.key, next);
                                                        }}
                                                        className={inputClass()}
                                                    />
                                                </div>
                                            </div>
                                        );
                                    })}

                                    {((Array.isArray(val) ? val : []).length < (field.validation?.maxTeamMembers ?? 10)) && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                const members = (Array.isArray(val) ? val : []) as TeamMemberEntry[];
                                                setFieldValue(field.key, [
                                                    ...members,
                                                    { name: '', email: '', phone: '', rollNumber: '' },
                                                ]);
                                            }}
                                            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-white/15 bg-white/5 hover:border-[#2DD4BF]/60 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-[#2DD4BF] transition-colors cursor-pointer"
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            Add Team Member
                                        </button>
                                    )}
                                </div>
                            )}

                            {err && (
                                <p role="alert" className="text-xs text-red-400 font-medium">
                                    {err}
                                </p>
                            )}
                        </motion.div>
                    );
                })}
            </AnimatePresence>

            {submitError && (
                <div
                    role="alert"
                    className="flex items-start gap-3 p-4 rounded-2xl border border-red-400/30 bg-red-500/10 text-red-300 text-sm"
                >
                    <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    <span>{submitError}</span>
                </div>
            )}

            <button
                type="submit"
                disabled={submitting || uploadingKey !== null}
                className="w-full py-4 px-8 rounded-full bg-white text-[#080808] font-black uppercase tracking-widest text-xs hover:bg-[#2DD4BF] hover:shadow-[0_0_30px_rgba(45,212,191,0.45)] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
                {submitting ? (
                    <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Submitting Registration...
                    </>
                ) : previewOnly ? (
                    'Test Preview Submission'
                ) : (
                    'Complete Registration'
                )}
            </button>
        </form>
    );
}
