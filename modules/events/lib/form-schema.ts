import { z } from 'zod';

export const FIELD_TYPES = [
    'short_text',
    'long_text',
    'email',
    'phone',
    'number',
    'dropdown',
    'radio',
    'checkbox',
    'date',
    'file_upload',
    'yes_no',
    'team_members',
] as const;

export type FormFieldType = (typeof FIELD_TYPES)[number];

export const FIELD_TYPE_LABELS: Record<FormFieldType, string> = {
    short_text: 'Short Text',
    long_text: 'Long Text',
    email: 'Email',
    phone: 'Phone Number',
    number: 'Number',
    dropdown: 'Dropdown',
    radio: 'Radio Buttons',
    checkbox: 'Checkboxes',
    date: 'Date',
    file_upload: 'File Upload',
    yes_no: 'Yes / No',
    team_members: 'Team Member Information',
};

export const conditionSchema = z.object({
    fieldKey: z.string().min(1),
    operator: z.enum(['equals', 'not_equals', 'contains', 'gt', 'lt']),
    value: z.string(),
});

export type FieldCondition = z.infer<typeof conditionSchema>;

export const validationRulesSchema = z.object({
    minLength: z.number().int().min(0).optional(),
    maxLength: z.number().int().min(1).optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    pattern: z.string().optional(),
    patternMessage: z.string().optional(),
    maxTeamMembers: z.number().int().min(1).max(10).optional(),
    minTeamMembers: z.number().int().min(1).max(10).optional(),
});

export type FieldValidationRules = z.infer<typeof validationRulesSchema>;

export const formFieldSchema = z.object({
    id: z.string().min(1),
    key: z
        .string()
        .min(1)
        .max(64)
        .regex(/^[a-z][a-z0-9_]*$/, 'Field key must be lowercase alphanumeric with underscores'),
    type: z.enum(FIELD_TYPES),
    label: z.string().min(1, 'Field label is required').max(120),
    placeholder: z.string().max(160).optional().default(''),
    helpText: z.string().max(240).optional().default(''),
    required: z.boolean().default(false),
    options: z.array(z.string().min(1).max(100)).optional().default([]),
    validation: validationRulesSchema.optional().default({}),
    condition: conditionSchema.nullable().optional().default(null),
});

export type FormFieldDefinition = z.infer<typeof formFieldSchema>;

export const eventFormSchema = z
    .array(formFieldSchema)
    .max(50, 'Form cannot exceed 50 fields')
    .superRefine((fields, ctx) => {
        const seenKeys = new Set<string>();
        const keyToIndex = new Map<string, number>();

        fields.forEach((field, idx) => {
            if (seenKeys.has(field.key)) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `Duplicate field key "${field.key}".`,
                    path: [idx, 'key'],
                });
            }
            seenKeys.add(field.key);
            keyToIndex.set(field.key, idx);

            if (['dropdown', 'radio', 'checkbox'].includes(field.type) && field.options.length === 0) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    message: `${FIELD_TYPE_LABELS[field.type]} requires at least one option.`,
                    path: [idx, 'options'],
                });
            }
        });

        // Validate conditional references exist and are non-circular
        fields.forEach((field, idx) => {
            if (field.condition) {
                if (field.condition.fieldKey === field.key) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: 'A field cannot depend on itself.',
                        path: [idx, 'condition', 'fieldKey'],
                    });
                } else if (!keyToIndex.has(field.condition.fieldKey)) {
                    ctx.addIssue({
                        code: z.ZodIssueCode.custom,
                        message: `Conditional target "${field.condition.fieldKey}" does not exist.`,
                        path: [idx, 'condition', 'fieldKey'],
                    });
                }
            }
        });
    });

export const teamMemberEntrySchema = z.object({
    name: z.string().trim().min(1, 'Member name is required').max(100),
    email: z.string().trim().email('Valid member email is required').max(160),
    phone: z.string().trim().regex(/^[+\d][\d\s-]{7,18}$/, 'Valid member phone is required').optional().or(z.literal('')),
    rollNumber: z.string().trim().max(40).optional().default(''),
});

export type TeamMemberEntry = z.infer<typeof teamMemberEntrySchema>;

/**
 * Evaluates whether a conditional field should be visible & active based on submitted form values.
 */
export function isFieldVisible(
    field: FormFieldDefinition,
    values: Record<string, unknown>
): boolean {
    if (!field.condition) return true;

    const { fieldKey, operator, value } = field.condition;
    const rawTarget = values[fieldKey];

    if (rawTarget === undefined || rawTarget === null) {
        return operator === 'not_equals';
    }

    const strTarget = Array.isArray(rawTarget)
        ? rawTarget.join(',').toLowerCase()
        : String(rawTarget).trim().toLowerCase();
    const expected = value.trim().toLowerCase();

    switch (operator) {
        case 'equals':
            return strTarget === expected;
        case 'not_equals':
            return strTarget !== expected;
        case 'contains':
            return strTarget.includes(expected);
        case 'gt':
            return Number(rawTarget) > Number(value);
        case 'lt':
            return Number(rawTarget) < Number(value);
        default:
            return true;
    }
}

export function slugifyFieldKey(label: string): string {
    const base = label
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/^_+|_+$/g, '');
    if (!base) return 'field';
    return /^[a-z]/.test(base) ? base.slice(0, 48) : `f_${base}`.slice(0, 48);
}

/**
 * Sensible starter schema used when creating a new event (fully editable in Form Builder).
 */
export function getDefaultEventFormFields(): FormFieldDefinition[] {
    return [
        {
            id: 'fld_full_name',
            key: 'full_name',
            type: 'short_text',
            label: 'Full Name',
            placeholder: 'Enter your full name',
            helpText: '',
            required: true,
            options: [],
            validation: { minLength: 2, maxLength: 100 },
            condition: null,
        },
        {
            id: 'fld_email',
            key: 'email',
            type: 'email',
            label: 'Email Address',
            placeholder: 'you@bitmesra.ac.in',
            helpText: 'Registration confirmation will reference this email.',
            required: true,
            options: [],
            validation: {},
            condition: null,
        },
        {
            id: 'fld_phone',
            key: 'phone',
            type: 'phone',
            label: 'Phone Number',
            placeholder: '+91 9876543210',
            helpText: '10-digit mobile or WhatsApp number.',
            required: true,
            options: [],
            validation: {},
            condition: null,
        },
        {
            id: 'fld_college',
            key: 'college',
            type: 'short_text',
            label: 'College / Institution',
            placeholder: 'BIT Mesra',
            helpText: '',
            required: true,
            options: [],
            validation: { minLength: 2, maxLength: 120 },
            condition: null,
        },
    ];
}
