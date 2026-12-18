import {
    type FormFieldDefinition,
    isFieldVisible,
    teamMemberEntrySchema,
} from './form-schema';

export interface ValidatedSubmission {
    participantName: string;
    participantEmail: string;
    participantPhone: string | null;
    cleanedData: Record<string, unknown>;
    fieldErrors: Record<string, string>;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d][\d\s()-]{7,18}$/;

function normalizePhone(phone: string): string {
    return phone.replace(/[\s()-]/g, '');
}

/**
 * Validates all submitted dynamic registration fields on the server against
 * the saved EventForm JSON schema, enforcing conditional visibility and types.
 */
export function validateDynamicSubmission(
    fields: FormFieldDefinition[],
    rawBody: Record<string, unknown>
): ValidatedSubmission {
    const fieldErrors: Record<string, string> = {};
    const cleanedData: Record<string, unknown> = {};

    let participantName = '';
    let participantEmail = '';
    let participantPhone: string | null = null;

    for (const field of fields) {
        if (!isFieldVisible(field, rawBody)) {
            continue;
        }

        const rawValue = rawBody[field.key];
        const isEmptyString = typeof rawValue === 'string' && rawValue.trim() === '';
        const isMissing =
            rawValue === undefined ||
            rawValue === null ||
            isEmptyString ||
            (Array.isArray(rawValue) && rawValue.length === 0);

        if (field.required && isMissing) {
            fieldErrors[field.key] = `${field.label} is required.`;
            continue;
        }

        if (isMissing) {
            cleanedData[field.key] = field.type === 'checkbox' ? [] : '';
            continue;
        }

        switch (field.type) {
            case 'short_text':
            case 'long_text': {
                const text = String(rawValue).trim();
                const minLen = field.validation?.minLength;
                const maxLen = field.validation?.maxLength ?? (field.type === 'long_text' ? 5000 : 300);

                if (minLen !== undefined && text.length < minLen) {
                    fieldErrors[field.key] = `${field.label} must be at least ${minLen} characters.`;
                    break;
                }
                if (text.length > maxLen) {
                    fieldErrors[field.key] = `${field.label} must be at most ${maxLen} characters.`;
                    break;
                }
                if (field.validation?.pattern) {
                    try {
                        const re = new RegExp(field.validation.pattern);
                        if (!re.test(text)) {
                            fieldErrors[field.key] =
                                field.validation.patternMessage || `${field.label} format is invalid.`;
                            break;
                        }
                    } catch {
                        // Ignore malformed admin regex cleanly
                    }
                }
                cleanedData[field.key] = text;
                if (!participantName && /(name|leader)/i.test(field.key + ' ' + field.label)) {
                    participantName = text;
                }
                break;
            }

            case 'email': {
                const email = String(rawValue).trim().toLowerCase();
                if (!EMAIL_REGEX.test(email) || email.length > 160) {
                    fieldErrors[field.key] = `Please enter a valid email address for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = email;
                if (!participantEmail) {
                    participantEmail = email;
                }
                break;
            }

            case 'phone': {
                const phoneRaw = String(rawValue).trim();
                const digitsOnly = phoneRaw.replace(/\D/g, '');
                if (!PHONE_REGEX.test(phoneRaw) || digitsOnly.length < 10 || digitsOnly.length > 15) {
                    fieldErrors[field.key] = `Please enter a valid phone number for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = phoneRaw;
                if (!participantPhone) {
                    participantPhone = normalizePhone(phoneRaw);
                }
                break;
            }

            case 'number': {
                const num = Number(rawValue);
                if (!Number.isFinite(num)) {
                    fieldErrors[field.key] = `${field.label} must be a valid number.`;
                    break;
                }
                if (field.validation?.min !== undefined && num < field.validation.min) {
                    fieldErrors[field.key] = `${field.label} must be at least ${field.validation.min}.`;
                    break;
                }
                if (field.validation?.max !== undefined && num > field.validation.max) {
                    fieldErrors[field.key] = `${field.label} must be at most ${field.validation.max}.`;
                    break;
                }
                cleanedData[field.key] = num;
                break;
            }

            case 'dropdown':
            case 'radio': {
                const choice = String(rawValue).trim();
                if (field.options.length > 0 && !field.options.includes(choice)) {
                    fieldErrors[field.key] = `Please select a valid option for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = choice;
                break;
            }

            case 'checkbox': {
                const items = Array.isArray(rawValue)
                    ? rawValue.map((v) => String(v).trim()).filter(Boolean)
                    : [String(rawValue).trim()].filter(Boolean);
                const invalid = field.options.length > 0 ? items.filter((i) => !field.options.includes(i)) : [];
                if (invalid.length > 0) {
                    fieldErrors[field.key] = `Invalid selection in ${field.label}.`;
                    break;
                }
                if (field.required && items.length === 0) {
                    fieldErrors[field.key] = `Select at least one option for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = items;
                break;
            }

            case 'date': {
                const dateStr = String(rawValue).trim();
                const parsed = new Date(dateStr);
                if (Number.isNaN(parsed.getTime())) {
                    fieldErrors[field.key] = `Please select a valid date for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = dateStr;
                break;
            }

            case 'yes_no': {
                const normalized = String(rawValue).trim().toLowerCase();
                if (!['yes', 'no', 'true', 'false'].includes(normalized)) {
                    fieldErrors[field.key] = `Please choose Yes or No for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = normalized === 'yes' || normalized === 'true' ? 'Yes' : 'No';
                break;
            }

            case 'file_upload': {
                // Accepts internal /api/assets/:id URLs or metadata object { url, filename }
                let fileUrl = '';
                if (typeof rawValue === 'string') {
                    fileUrl = rawValue.trim();
                } else if (typeof rawValue === 'object' && rawValue !== null && 'url' in rawValue) {
                    fileUrl = String((rawValue as { url: unknown }).url).trim();
                }
                if (!fileUrl.startsWith('/api/assets/') && !fileUrl.startsWith('https://')) {
                    fieldErrors[field.key] = `Please upload a valid file for ${field.label}.`;
                    break;
                }
                cleanedData[field.key] = rawValue;
                break;
            }

            case 'team_members': {
                if (!Array.isArray(rawValue)) {
                    fieldErrors[field.key] = `${field.label} must be a list of team members.`;
                    break;
                }
                const minMembers = field.validation?.minTeamMembers ?? (field.required ? 1 : 0);
                const maxMembers = field.validation?.maxTeamMembers ?? 10;

                if (rawValue.length < minMembers) {
                    fieldErrors[field.key] = `Add at least ${minMembers} team member(s).`;
                    break;
                }
                if (rawValue.length > maxMembers) {
                    fieldErrors[field.key] = `Maximum ${maxMembers} team members allowed.`;
                    break;
                }

                const parsedMembers = [];
                let memberInvalid = false;
                for (let idx = 0; idx < rawValue.length; idx++) {
                    const result = teamMemberEntrySchema.safeParse(rawValue[idx]);
                    if (!result.success) {
                        fieldErrors[field.key] = `Team member ${idx + 1}: ${result.error.issues[0]?.message || 'Invalid details'}`;
                        memberInvalid = true;
                        break;
                    }
                    parsedMembers.push(result.data);
                }
                if (!memberInvalid) {
                    cleanedData[field.key] = parsedMembers;
                }
                break;
            }
        }
    }

    // Fallback extraction if form doesn't use explicit full_name/email/phone keys
    if (!participantName) {
        const candidate = Object.entries(cleanedData).find(([k, v]) => typeof v === 'string' && v.length > 0 && /name/i.test(k));
        participantName = candidate ? String(candidate[1]) : 'Participant';
    }
    if (!participantEmail) {
        const candidate = Object.values(cleanedData).find((v) => typeof v === 'string' && EMAIL_REGEX.test(v));
        participantEmail = candidate ? String(candidate).toLowerCase() : '';
    }

    return {
        participantName,
        participantEmail,
        participantPhone,
        cleanedData,
        fieldErrors,
    };
}
