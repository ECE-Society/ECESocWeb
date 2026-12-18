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

export function slugifyEventTitle(title: string): string {
    return (
        title
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
            .slice(0, 72) || `event-${Date.now()}`
    );
}
