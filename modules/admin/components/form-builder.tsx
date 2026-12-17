'use client';

import { useState } from 'react';
import {
    ArrowDown,
    ArrowUp,
    Check,
    Eye,
    Loader2,
    Plus,
    Save,
    Sparkles,
    Trash2,
} from 'lucide-react';
import {
    FIELD_TYPES,
    FIELD_TYPE_LABELS,
    type FormFieldDefinition,
    type FormFieldType,
    slugifyFieldKey,
} from '@/modules/events/lib/form-schema';
import { DynamicRegistrationForm } from '@/modules/events/components/dynamic-registration-form';

interface FormBuilderProps {
    eventId: string;
    eventSlug: string;
    eventTitle: string;
    initialFields: FormFieldDefinition[];
}

export function FormBuilder({
    eventId,
    eventSlug,
    eventTitle,
    initialFields,
}: FormBuilderProps) {
    const [fields, setFields] = useState<FormFieldDefinition[]>(initialFields);
    const [mode, setMode] = useState<'builder' | 'preview'>('builder');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [savedNotice, setSavedNotice] = useState<string | null>(null);

    const makeUniqueKey = (label: string, excludeId?: string) => {
        const base = slugifyFieldKey(label);
        const used = new Set(fields.filter((f) => f.id !== excludeId).map((f) => f.key));
        if (!used.has(base)) return base;
        let idx = 2;
        while (used.has(`${base}_${idx}`)) idx++;
        return `${base}_${idx}`;
    };

    const addField = (type: FormFieldType) => {
        const label = `${FIELD_TYPE_LABELS[type]}`;
        const id = `fld_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const key = makeUniqueKey(label);
        const needsOptions = ['dropdown', 'radio', 'checkbox'].includes(type);

        const nextField: FormFieldDefinition = {
            id,
            key,
            type,
            label,
            placeholder: '',
            helpText: '',
            required: false,
            options: needsOptions ? ['Option 1', 'Option 2'] : [],
            validation: type === 'team_members' ? { minTeamMembers: 1, maxTeamMembers: 4 } : {},
            condition: null,
        };
        setFields((prev) => [...prev, nextField]);
        setSavedNotice(null);
    };

    const applyTeamPreset = () => {
        const existingKeys = new Set(fields.map((f) => f.key));
        const additions: FormFieldDefinition[] = [];

        if (!existingKeys.has('participation_type')) {
            additions.push({
                id: 'fld_participation_type',
                key: 'participation_type',
                type: 'radio',
                label: 'Participation Type',
                placeholder: '',
                helpText: '',
                required: true,
                options: ['Solo', 'Team'],
                validation: {},
                condition: null,
            });
        }
        if (!existingKeys.has('team_name')) {
            additions.push({
                id: 'fld_team_name',
                key: 'team_name',
                type: 'short_text',
                label: 'Team Name',
                placeholder: 'Enter your team name',
                helpText: '',
                required: true,
                options: [],
                validation: { minLength: 2, maxLength: 80 },
                condition: { fieldKey: 'participation_type', operator: 'equals', value: 'Team' },
            });
        }
        if (!existingKeys.has('team_size')) {
            additions.push({
                id: 'fld_team_size',
                key: 'team_size',
                type: 'number',
                label: 'Team Size',
                placeholder: '2 to 4',
                helpText: 'Including team leader',
                required: true,
                options: [],
                validation: { min: 2, max: 5 },
                condition: { fieldKey: 'participation_type', operator: 'equals', value: 'Team' },
            });
        }
        if (!existingKeys.has('team_members')) {
            additions.push({
                id: 'fld_team_members',
                key: 'team_members',
                type: 'team_members',
                label: 'Team Member Details',
                placeholder: '',
                helpText: 'Add teammates (excluding team leader)',
                required: true,
                options: [],
                validation: { minTeamMembers: 1, maxTeamMembers: 4 },
                condition: { fieldKey: 'participation_type', operator: 'equals', value: 'Team' },
            });
        }

        if (additions.length > 0) {
            setFields((prev) => [...prev, ...additions]);
            setSavedNotice(`Added ${additions.length} team competition fields.`);
        }
    };

    const updateField = (id: string, patch: Partial<FormFieldDefinition>) => {
        setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)));
        setError(null);
        setSavedNotice(null);
    };

    const moveField = (index: number, delta: -1 | 1) => {
        const target = index + delta;
        if (target < 0 || target >= fields.length) return;
        setFields((prev) => {
            const copy = [...prev];
            [copy[index], copy[target]] = [copy[target], copy[index]];
            return copy;
        });
        setSavedNotice(null);
    };

    const removeField = (id: string) => {
        setFields((prev) => prev.filter((f) => f.id !== id));
        setSavedNotice(null);
    };

    const handleSave = async () => {
        setSaving(true);
        setError(null);
        setSavedNotice(null);
        try {
            const res = await fetch(`/api/admin/events/${eventId}/form`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ schema: fields }),
            });
            const json = await res.json();
            if (!res.ok) {
                throw new Error(json.error || 'Could not save form schema.');
            }
            setSavedNotice(`Form saved cleanly (Version ${json.form.version}).`);
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Save failed.');
        } finally {
            setSaving(false);
        }
    };

    const inputCls =
        'w-full bg-[#161616] border border-white/10 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:border-[#2DD4BF]/60 transition-colors';

    return (
        <div className="space-y-6">
            {/* Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl border border-white/10 bg-[#111]">
                <div className="flex items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setMode('builder')}
                        className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                            mode === 'builder'
                                ? 'bg-[#2DD4BF] text-[#080808]'
                                : 'bg-white/5 text-neutral-300 hover:text-white'
                        }`}
                    >
                        Field Editor ({fields.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('preview')}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors ${
                            mode === 'preview'
                                ? 'bg-[#2DD4BF] text-[#080808]'
                                : 'bg-white/5 text-neutral-300 hover:text-white'
                        }`}
                    >
                        <Eye className="w-3.5 h-3.5" />
                        Live Preview
                    </button>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={applyTeamPreset}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full border border-white/15 bg-white/5 hover:border-[#2DD4BF]/50 text-xs font-bold uppercase tracking-wider text-neutral-200 hover:text-[#2DD4BF] cursor-pointer transition-colors"
                    >
                        <Sparkles className="w-3.5 h-3.5 text-[#2DD4BF]" />
                        Add Team Fields Preset
                    </button>
                    <button
                        type="button"
                        disabled={saving}
                        onClick={handleSave}
                        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-[#080808] font-black uppercase tracking-wider text-xs hover:bg-[#2DD4BF] transition-colors cursor-pointer disabled:opacity-60"
                    >
                        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                        Save Form
                    </button>
                </div>
            </div>

            {error && (
                <div role="alert" className="p-4 rounded-2xl border border-red-400/30 bg-red-500/10 text-red-300 text-sm">
                    {error}
                </div>
            )}

            {savedNotice && (
                <div role="status" className="flex items-center gap-2 p-4 rounded-2xl border border-[#2DD4BF]/30 bg-[#2DD4BF]/10 text-[#2DD4BF] text-sm font-medium">
                    <Check className="w-4 h-4 shrink-0" />
                    {savedNotice}
                </div>
            )}

            {mode === 'preview' ? (
                <div className="max-w-2xl mx-auto rounded-3xl border border-white/10 bg-[#111]/90 p-8 md:p-10 space-y-6">
                    <div className="border-b border-white/10 pb-4">
                        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#2DD4BF]">
                            Live Registration Preview
                        </span>
                        <h2 className="text-2xl font-black text-white font-headline mt-1">
                            Register for {eventTitle}
                        </h2>
                    </div>
                    <DynamicRegistrationForm
                        slug={eventSlug}
                        eventTitle={eventTitle}
                        fields={fields}
                        previewOnly
                    />
                </div>
            ) : (
                <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-6 items-start">
                    {/* Field Type Palette */}
                    <div className="rounded-3xl border border-white/10 bg-[#111]/90 p-5 space-y-3 xl:sticky xl:top-28">
                        <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#2DD4BF] block">
                            Add Field Type
                        </span>
                        <div className="grid grid-cols-2 xl:grid-cols-1 gap-2">
                            {FIELD_TYPES.map((t) => (
                                <button
                                    key={t}
                                    type="button"
                                    onClick={() => addField(t)}
                                    className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-white/10 bg-[#161616] hover:border-[#2DD4BF]/50 hover:bg-[#2DD4BF]/10 text-xs font-semibold text-neutral-200 hover:text-white transition-colors cursor-pointer text-left"
                                >
                                    <span>{FIELD_TYPE_LABELS[t]}</span>
                                    <Plus className="w-3.5 h-3.5 text-[#2DD4BF] shrink-0" />
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Editable Fields Stack */}
                    <div className="space-y-4">
                        {fields.length === 0 ? (
                            <div className="rounded-3xl border border-dashed border-white/15 p-12 text-center text-neutral-400">
                                No form fields yet. Pick any field type on the left to start building.
                            </div>
                        ) : (
                            fields.map((field, index) => {
                                const hasOptions = ['dropdown', 'radio', 'checkbox'].includes(field.type);
                                const otherFields = fields.filter((f) => f.id !== field.id);

                                return (
                                    <div
                                        key={field.id}
                                        className="rounded-3xl border border-white/10 bg-[#111]/90 p-5 sm:p-6 space-y-4"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/10">
                                            <div className="flex items-center gap-2.5">
                                                <span className="font-mono text-xs text-neutral-400">
                                                    #{(index + 1).toString().padStart(2, '0')}
                                                </span>
                                                <span className="px-2.5 py-0.5 rounded-full bg-[#2DD4BF]/10 border border-[#2DD4BF]/25 text-[10px] font-bold uppercase tracking-wider text-[#2DD4BF]">
                                                    {FIELD_TYPE_LABELS[field.type]}
                                                </span>
                                                <span className="font-mono text-xs text-neutral-400">
                                                    key: {field.key}
                                                </span>
                                            </div>

                                            <div className="flex items-center gap-1.5">
                                                <label className="inline-flex items-center gap-1.5 mr-3 text-xs font-semibold text-neutral-300 cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={field.required}
                                                        onChange={(e) => updateField(field.id, { required: e.target.checked })}
                                                        className="accent-[#2DD4BF]"
                                                    />
                                                    Required
                                                </label>
                                                <button
                                                    type="button"
                                                    disabled={index === 0}
                                                    onClick={() => moveField(index, -1)}
                                                    aria-label="Move field up"
                                                    className="p-2 rounded-lg border border-white/10 text-neutral-300 hover:text-white disabled:opacity-30 cursor-pointer"
                                                >
                                                    <ArrowUp className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    disabled={index === fields.length - 1}
                                                    onClick={() => moveField(index, 1)}
                                                    aria-label="Move field down"
                                                    className="p-2 rounded-lg border border-white/10 text-neutral-300 hover:text-white disabled:opacity-30 cursor-pointer"
                                                >
                                                    <ArrowDown className="w-3.5 h-3.5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => removeField(field.id)}
                                                    aria-label="Remove field"
                                                    className="p-2 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/10 cursor-pointer"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                    Label *
                                                </label>
                                                <input
                                                    type="text"
                                                    value={field.label}
                                                    onChange={(e) => updateField(field.id, { label: e.target.value })}
                                                    className={inputCls}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                    Field Key
                                                </label>
                                                <input
                                                    type="text"
                                                    value={field.key}
                                                    onChange={(e) =>
                                                        updateField(field.id, {
                                                            key: e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, '_'),
                                                        })
                                                    }
                                                    className={inputCls}
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                    Placeholder
                                                </label>
                                                <input
                                                    type="text"
                                                    value={field.placeholder || ''}
                                                    onChange={(e) => updateField(field.id, { placeholder: e.target.value })}
                                                    className={inputCls}
                                                />
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                    Help Text (Optional)
                                                </label>
                                                <input
                                                    type="text"
                                                    value={field.helpText || ''}
                                                    onChange={(e) => updateField(field.id, { helpText: e.target.value })}
                                                    placeholder="Shown below label..."
                                                    className={inputCls}
                                                />
                                            </div>

                                            {hasOptions && (
                                                <div>
                                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                        Options (Comma-separated)
                                                    </label>
                                                    <input
                                                        type="text"
                                                        value={field.options.join(', ')}
                                                        onChange={(e) =>
                                                            updateField(field.id, {
                                                                options: e.target.value
                                                                    .split(',')
                                                                    .map((s) => s.trim())
                                                                    .filter(Boolean),
                                                            })
                                                        }
                                                        placeholder="Solo, Team"
                                                        className={inputCls}
                                                    />
                                                </div>
                                            )}

                                            {field.type === 'team_members' && (
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                            Min Members
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            max={10}
                                                            value={field.validation?.minTeamMembers ?? 1}
                                                            onChange={(e) =>
                                                                updateField(field.id, {
                                                                    validation: {
                                                                        ...field.validation,
                                                                        minTeamMembers: Number(e.target.value) || 1,
                                                                    },
                                                                })
                                                            }
                                                            className={inputCls}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                            Max Members
                                                        </label>
                                                        <input
                                                            type="number"
                                                            min={1}
                                                            max={10}
                                                            value={field.validation?.maxTeamMembers ?? 4}
                                                            onChange={(e) =>
                                                                updateField(field.id, {
                                                                    validation: {
                                                                        ...field.validation,
                                                                        maxTeamMembers: Number(e.target.value) || 4,
                                                                    },
                                                                })
                                                            }
                                                            className={inputCls}
                                                        />
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Validation & Conditional Visibility */}
                                        <div className="pt-3 border-t border-white/5 grid grid-cols-1 lg:grid-cols-2 gap-4">
                                            {['short_text', 'long_text', 'number'].includes(field.type) && (
                                                <div className="grid grid-cols-2 gap-3">
                                                    <div>
                                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                            {field.type === 'number' ? 'Min Value' : 'Min Length'}
                                                        </label>
                                                        <input
                                                            type="number"
                                                            value={
                                                                field.type === 'number'
                                                                    ? field.validation?.min ?? ''
                                                                    : field.validation?.minLength ?? ''
                                                            }
                                                            onChange={(e) => {
                                                                const v = e.target.value ? Number(e.target.value) : undefined;
                                                                updateField(field.id, {
                                                                    validation: {
                                                                        ...field.validation,
                                                                        ...(field.type === 'number'
                                                                            ? { min: v }
                                                                            : { minLength: v }),
                                                                    },
                                                                });
                                                            }}
                                                            className={inputCls}
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400 mb-1">
                                                            {field.type === 'number' ? 'Max Value' : 'Max Length'}
                                                        </label>
                                                        <input
                                                            type="number"
                                                            value={
                                                                field.type === 'number'
                                                                    ? field.validation?.max ?? ''
                                                                    : field.validation?.maxLength ?? ''
                                                            }
                                                            onChange={(e) => {
                                                                const v = e.target.value ? Number(e.target.value) : undefined;
                                                                updateField(field.id, {
                                                                    validation: {
                                                                        ...field.validation,
                                                                        ...(field.type === 'number'
                                                                            ? { max: v }
                                                                            : { maxLength: v }),
                                                                    },
                                                                });
                                                            }}
                                                            className={inputCls}
                                                        />
                                                    </div>
                                                </div>
                                            )}

                                            {otherFields.length > 0 && (
                                                <div className="space-y-1">
                                                    <label className="block text-[11px] font-bold uppercase tracking-wider text-neutral-400">
                                                        Conditional Display Rule (Optional)
                                                    </label>
                                                    <div className="grid grid-cols-3 gap-2">
                                                        <select
                                                            value={field.condition?.fieldKey || ''}
                                                            onChange={(e) => {
                                                                const fk = e.target.value;
                                                                if (!fk) {
                                                                    updateField(field.id, { condition: null });
                                                                } else {
                                                                    updateField(field.id, {
                                                                        condition: {
                                                                            fieldKey: fk,
                                                                            operator: field.condition?.operator ?? 'equals',
                                                                            value: field.condition?.value ?? '',
                                                                        },
                                                                    });
                                                                }
                                                            }}
                                                            className={inputCls}
                                                        >
                                                            <option value="" className="bg-[#111]">Always show</option>
                                                            {otherFields.map((of) => (
                                                                <option key={of.id} value={of.key} className="bg-[#111]">
                                                                    When {of.label}
                                                                </option>
                                                            ))}
                                                        </select>
                                                        {field.condition && (
                                                            <>
                                                                <select
                                                                    value={field.condition.operator}
                                                                    onChange={(e) =>
                                                                        updateField(field.id, {
                                                                            condition: {
                                                                                ...field.condition!,
                                                                                operator: e.target.value as NonNullable<FormFieldDefinition['condition']>['operator'],
                                                                            },
                                                                        })
                                                                    }
                                                                    className={inputCls}
                                                                >
                                                                    <option value="equals" className="bg-[#111]">equals</option>
                                                                    <option value="not_equals" className="bg-[#111]">not equals</option>
                                                                    <option value="contains" className="bg-[#111]">contains</option>
                                                                    <option value="gt" className="bg-[#111]">&gt;</option>
                                                                    <option value="lt" className="bg-[#111]">&lt;</option>
                                                                </select>
                                                                <input
                                                                    type="text"
                                                                    placeholder="Value..."
                                                                    value={field.condition.value}
                                                                    onChange={(e) =>
                                                                        updateField(field.id, {
                                                                            condition: {
                                                                                ...field.condition!,
                                                                                value: e.target.value,
                                                                            },
                                                                        })
                                                                    }
                                                                    className={inputCls}
                                                                />
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
