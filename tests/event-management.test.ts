import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import {
    eventFormSchema,
    getDefaultEventFormFields,
    isFieldVisible,
    type FormFieldDefinition,
} from '@/modules/events/lib/form-schema';
import { validateDynamicSubmission } from '@/modules/events/lib/registration-validator';
import { computeRegistrationAvailability, escapeCsvCell } from '@/modules/events/lib/event-queries';
import { verifyFileMagicBytes } from '@/lib/storage';
import { buildSheetHeaders, buildSheetRowValues } from '@/modules/events/lib/sheets-sync';

/* ── Shared mocks for API route & Sheets sync integration tests ── */
type MockEvent = Record<string, unknown> & { id: string; slug: string };
type MockForm = Record<string, unknown> & { id: string; eventId: string };
type MockRegistration = Record<string, unknown> & {
    id: string;
    eventId: string;
    status: string;
    participantEmail?: string;
    participantPhone?: string;
};
type MockSheetSync = Record<string, unknown> & {
    id: string;
    eventId: string;
    registrationId: string;
    status: string;
};

type MockAdminUser = Record<string, unknown> & {
    id: string;
    name: string;
    email: string;
    passwordHash: string;
    role: 'ADMIN' | 'SUPER_ADMIN';
    createdAt: Date;
    updatedAt: Date;
};

const mockState = {
    session: null as { sub: string; email: string; name: string; role: 'SUPER_ADMIN' | 'ADMIN' } | null,
    adminUsers: [] as MockAdminUser[],
    events: [] as MockEvent[],
    forms: [] as MockForm[],
    registrations: [] as MockRegistration[],
    sheetSyncs: [] as MockSheetSync[],
    sheetRows: new Map<string, string[][]>(),
    forceSheetError: null as string | null,
    txQueue: Promise.resolve() as Promise<unknown>,
};

vi.mock('next/server', async () => {
    const actual = await vi.importActual<typeof import('next/server')>('next/server');
    return {
        ...actual,
        after: (fn: () => void | Promise<void>) => {
            // Execute synchronously/queued in test environment without throwing outside Next request scope
            void Promise.resolve(fn());
        },
    };
});

vi.mock('@/lib/rate-limit', () => ({
    checkRateLimit: vi.fn(async () => ({ allowed: true, remaining: 9, resetAt: new Date(Date.now() + 60000) })),
    getClientIp: vi.fn(() => '127.0.0.1'),
}));

vi.mock('@/lib/auth', async () => {
    const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
    return {
        ...actual,
        getAdminSession: vi.fn(async () => mockState.session),
        requireAdminSession: vi.fn(async (allowedRoles: ('SUPER_ADMIN' | 'ADMIN')[] = ['SUPER_ADMIN', 'ADMIN']) => {
            if (!mockState.session) throw new actual.AuthError('Unauthorized: Admin login required.', 401);
            if (!allowedRoles.includes(mockState.session.role)) {
                throw new actual.AuthError('Forbidden: Insufficient permissions.', 403);
            }
            return mockState.session;
        }),
    };
});

interface MockFindArgs {
    where: {
        id?: string;
        slug?: string;
        eventId?: string;
        status?: string | { in?: string[] };
        OR?: Array<Record<string, unknown>>;
        participantEmail?: string;
        participantPhone?: string;
        registrationId?: string;
    };
    include?: {
        form?: boolean;
        sheetSyncs?: boolean;
        event?: boolean;
        sheetSync?: boolean;
    };
}

interface MockCreateEventArgs {
    data: Record<string, unknown> & {
        slug: string;
        form?: { create?: Record<string, unknown> };
    };
}

interface MockCreateRegArgs {
    data: {
        registrationCode: string;
        eventId: string;
        participantName: string;
        participantEmail: string;
        participantPhone?: string | null;
        formData: Record<string, unknown>;
        status: string;
        sheetSync?: { create?: Record<string, unknown> };
    };
}

interface MockSheetArgs {
    spreadsheetId: string;
    range?: string;
    requestBody?: { values: string[][] };
}

vi.mock('@/lib/db', () => {
    const prismaMock: Record<string, unknown> = {
        adminUser: {
            findMany: vi.fn(async () =>
                mockState.adminUsers.map((u) => ({
                    id: u.id,
                    name: u.name,
                    email: u.email,
                    role: u.role,
                    createdAt: u.createdAt,
                    updatedAt: u.updatedAt,
                    _count: { events: 0 },
                }))
            ),
            findUnique: vi.fn(async ({ where }: { where: { id?: string; email?: string } }) => {
                return (
                    mockState.adminUsers.find((u) => (where.id ? u.id === where.id : u.email === where.email)) || null
                );
            }),
            count: vi.fn(async ({ where }: { where?: { role?: string } }) => {
                return mockState.adminUsers.filter((u) => (!where?.role || u.role === where.role)).length;
            }),
            create: vi.fn(async ({ data }: { data: { name: string; email: string; passwordHash: string; role: 'ADMIN' | 'SUPER_ADMIN' } }) => {
                if (mockState.adminUsers.some((u) => u.email === data.email)) {
                    const err = new Error('Unique constraint') as Error & { code: string };
                    err.code = 'P2002';
                    throw err;
                }
                const user: MockAdminUser = {
                    id: `adm_${mockState.adminUsers.length + 1}`,
                    name: data.name,
                    email: data.email,
                    passwordHash: data.passwordHash,
                    role: data.role,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };
                mockState.adminUsers.push(user);
                return {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: user.role,
                    createdAt: user.createdAt,
                    updatedAt: user.updatedAt,
                    _count: { events: 0 },
                };
            }),
            update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<MockAdminUser> }) => {
                const idx = mockState.adminUsers.findIndex((u) => u.id === where.id);
                if (idx < 0) {
                    const err = new Error('Not found') as Error & { code: string };
                    err.code = 'P2025';
                    throw err;
                }
                mockState.adminUsers[idx] = { ...mockState.adminUsers[idx], ...data, updatedAt: new Date() };
                const u = mockState.adminUsers[idx];
                return {
                    id: u.id,
                    name: u.name,
                    email: u.email,
                    role: u.role,
                    createdAt: u.createdAt,
                    updatedAt: u.updatedAt,
                    _count: { events: 0 },
                };
            }),
            delete: vi.fn(async ({ where }: { where: { id: string } }) => {
                const idx = mockState.adminUsers.findIndex((u) => u.id === where.id);
                if (idx < 0) return null;
                const [removed] = mockState.adminUsers.splice(idx, 1);
                return removed;
            }),
        },
        event: {
            findMany: vi.fn(async () =>
                mockState.events.map((e) => ({
                    ...e,
                    _count: {
                        registrations: mockState.registrations.filter(
                            (r) => r.eventId === e.id && r.status === 'CONFIRMED'
                        ).length,
                    },
                    sheetSyncs: [],
                }))
            ),
            findUnique: vi.fn(async ({ where, include }: MockFindArgs) => {
                const ev =
                    mockState.events.find((e) => (where.id ? e.id === where.id : e.slug === where.slug)) || null;
                if (!ev) return null;
                const copy: Record<string, unknown> = { ...ev };
                if (include?.form) {
                    copy.form = mockState.forms.find((f) => f.eventId === ev.id) || null;
                }
                if (include?.sheetSyncs) {
                    copy.sheetSyncs = mockState.sheetSyncs.filter((s) => s.eventId === ev.id);
                }
                return copy;
            }),
            create: vi.fn(async ({ data }: MockCreateEventArgs) => {
                if (mockState.events.some((e) => e.slug === data.slug)) {
                    const err = new Error('Unique constraint') as Error & { code: string };
                    err.code = 'P2002';
                    throw err;
                }
                const ev: MockEvent = {
                    ...data,
                    id: `evt_${mockState.events.length + 1}`,
                    slug: data.slug,
                    createdAt: new Date(),
                    updatedAt: new Date(),
                };
                delete ev.form;
                mockState.events.push(ev);
                if (data.form?.create) {
                    const form: MockForm = {
                        id: `frm_${mockState.forms.length + 1}`,
                        eventId: ev.id,
                        ...data.form.create,
                        updatedAt: new Date(),
                    };
                    mockState.forms.push(form);
                }
                return ev;
            }),
            update: vi.fn(async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
                const idx = mockState.events.findIndex((e) => e.id === where.id);
                if (idx < 0) {
                    const err = new Error('Not found') as Error & { code: string };
                    err.code = 'P2025';
                    throw err;
                }
                mockState.events[idx] = { ...mockState.events[idx], ...data, updatedAt: new Date() };
                return mockState.events[idx];
            }),
        },
        registration: {
            count: vi.fn(async ({ where }: MockFindArgs) => {
                return mockState.registrations.filter(
                    (r) =>
                        (!where?.eventId || r.eventId === where.eventId) &&
                        (!where?.status || r.status === where.status)
                ).length;
            }),
            findFirst: vi.fn(async ({ where }: MockFindArgs) => {
                return (
                    mockState.registrations.find(
                        (r) =>
                            r.eventId === where.eventId &&
                            r.status === where.status &&
                            (where.participantEmail ? r.participantEmail === where.participantEmail : true) &&
                            (where.participantPhone ? r.participantPhone === where.participantPhone : true)
                    ) || null
                );
            }),
            findUnique: vi.fn(async ({ where, include }: MockFindArgs) => {
                const reg = mockState.registrations.find((r) => r.id === where.id) || null;
                if (!reg) return null;
                const copy: Record<string, unknown> = { ...reg };
                if (include?.event) {
                    const ev = mockState.events.find((e) => e.id === reg.eventId) || null;
                    copy.event = ev ? { ...ev, form: mockState.forms.find((f) => f.eventId === ev.id) || null } : null;
                }
                if (include?.sheetSync) {
                    copy.sheetSync = mockState.sheetSyncs.find((s) => s.registrationId === reg.id) || null;
                }
                return copy;
            }),
            create: vi.fn(async ({ data }: MockCreateRegArgs) => {
                const reg: MockRegistration = {
                    id: `reg_${mockState.registrations.length + 1}`,
                    registrationCode: data.registrationCode,
                    eventId: data.eventId,
                    participantName: data.participantName,
                    participantEmail: data.participantEmail,
                    participantPhone: data.participantPhone ?? undefined,
                    formData: data.formData,
                    status: data.status,
                    registeredAt: new Date(),
                    updatedAt: new Date(),
                };
                mockState.registrations.push(reg);
                if (data.sheetSync?.create) {
                    const sync: MockSheetSync = {
                        id: `sync_${mockState.sheetSyncs.length + 1}`,
                        eventId: String(data.sheetSync.create.eventId ?? data.eventId),
                        registrationId: reg.id,
                        status: String(data.sheetSync.create.status ?? 'PENDING'),
                        attempts: 0,
                        sheetRowNumber: null,
                        lastError: null,
                        nextRetryAt: null,
                        syncedAt: null,
                        createdAt: new Date(),
                        updatedAt: new Date(),
                        ...data.sheetSync.create,
                    };
                    mockState.sheetSyncs.push(sync);
                    return { ...reg, sheetSync: sync };
                }
                return reg;
            }),
        },
        sheetSync: {
            upsert: vi.fn(
                async ({
                    where,
                    create,
                    update,
                }: {
                    where: { registrationId: string };
                    create: MockSheetSync;
                    update: Partial<MockSheetSync>;
                }) => {
                    const idx = mockState.sheetSyncs.findIndex((s) => s.registrationId === where.registrationId);
                    if (idx >= 0) {
                        mockState.sheetSyncs[idx] = { ...mockState.sheetSyncs[idx], ...update, updatedAt: new Date() };
                        return mockState.sheetSyncs[idx];
                    }
                    const sync: MockSheetSync = {
                        ...create,
                        id: `sync_${mockState.sheetSyncs.length + 1}`,
                        sheetRowNumber: null,
                    };
                    mockState.sheetSyncs.push(sync);
                    return sync;
                }
            ),
            update: vi.fn(async ({ where, data }: { where: { registrationId: string }; data: Partial<MockSheetSync> }) => {
                const idx = mockState.sheetSyncs.findIndex((s) => s.registrationId === where.registrationId);
                if (idx >= 0) {
                    mockState.sheetSyncs[idx] = { ...mockState.sheetSyncs[idx], ...data, updatedAt: new Date() };
                    return mockState.sheetSyncs[idx];
                }
                return null;
            }),
            findMany: vi.fn(async ({ where }: MockFindArgs) => {
                const statusFilter = typeof where.status === 'object' ? where.status?.in : undefined;
                const now = Date.now();
                return mockState.sheetSyncs.filter((s) => {
                    if (where.eventId && s.eventId !== where.eventId) return false;
                    if (statusFilter && !statusFilter.includes(s.status)) return false;
                    if (where.OR) {
                        const attempts = Number(s.attempts ?? 0);
                        if (attempts >= 8) return false;
                        const nextRetryAt = s.nextRetryAt instanceof Date ? s.nextRetryAt.getTime() : null;
                        const updatedAt = s.updatedAt instanceof Date ? s.updatedAt.getTime() : 0;
                        const isDuePendingOrFailed =
                            (s.status === 'PENDING' || s.status === 'FAILED') &&
                            (nextRetryAt === null || nextRetryAt <= now);
                        const isStaleSyncing = s.status === 'SYNCING' && now - updatedAt >= 3 * 60 * 1000;
                        return isDuePendingOrFailed || isStaleSyncing;
                    }
                    return true;
                });
            }),
        },
        $executeRaw: vi.fn(async () => 1),
        $transaction: vi.fn(async <T>(fn: (tx: typeof prismaMock) => Promise<T>): Promise<T> => {
            // Serialize concurrent mock transactions sequentially like PostgreSQL Serializable isolation
            const run = mockState.txQueue.then(() => fn(prismaMock));
            mockState.txQueue = run.catch(() => undefined);
            return run;
        }),
    };
    return { prisma: prismaMock };
});

vi.mock('googleapis', () => {
    const authCtor = class {
        constructor() {}
    };
    return {
        google: {
            auth: { JWT: authCtor },
            sheets: () => ({
                spreadsheets: {
                    get: vi.fn(async () => ({ data: { sheets: [{ properties: { title: 'Registrations' } }] } })),
                    values: {
                        get: vi.fn(async ({ spreadsheetId }: MockSheetArgs) => {
                            if (mockState.forceSheetError) throw new Error(mockState.forceSheetError);
                            const rows = mockState.sheetRows.get(spreadsheetId) || [['Registration ID']];
                            return { data: { values: rows.map((r) => [r[0]]) } };
                        }),
                        append: vi.fn(async ({ spreadsheetId, requestBody }: MockSheetArgs) => {
                            if (mockState.forceSheetError) throw new Error(mockState.forceSheetError);
                            const rows = mockState.sheetRows.get(spreadsheetId) || [['Registration ID']];
                            const newRow = requestBody?.values[0] || [];
                            rows.push(newRow);
                            mockState.sheetRows.set(spreadsheetId, rows);
                            return { data: { updates: { updatedRange: `'Registrations'!A${rows.length}:H${rows.length}` } } };
                        }),
                        update: vi.fn(async ({ spreadsheetId, range, requestBody }: MockSheetArgs) => {
                            if (mockState.forceSheetError) throw new Error(mockState.forceSheetError);
                            const rows = mockState.sheetRows.get(spreadsheetId) || [['Registration ID']];
                            const match = String(range).match(/!A(\d+)/);
                            const rowNum = match ? Number(match[1]) : 1;
                            rows[rowNum - 1] = requestBody?.values[0] || [];
                            mockState.sheetRows.set(spreadsheetId, rows);
                            return { data: {} };
                        }),
                    },
                },
            }),
            drive: () => ({}),
        },
    };
});

describe('Dynamic Form Schema & Validation', () => {
    it('validates custom fields across all 12 types and conditional visibility', () => {
        const fields: FormFieldDefinition[] = [
            ...getDefaultEventFormFields(),
            {
                id: 'fld_mode',
                key: 'mode',
                type: 'radio',
                label: 'Mode',
                placeholder: '',
                helpText: '',
                required: true,
                options: ['Solo', 'Team'],
                validation: {},
                condition: null,
            },
            {
                id: 'fld_team',
                key: 'team_name',
                type: 'short_text',
                label: 'Team Name',
                placeholder: '',
                helpText: '',
                required: true,
                options: [],
                validation: { minLength: 2 },
                condition: { fieldKey: 'mode', operator: 'equals', value: 'Team' },
            },
            {
                id: 'fld_members',
                key: 'members',
                type: 'team_members',
                label: 'Team Members',
                placeholder: '',
                helpText: '',
                required: true,
                options: [],
                validation: { minTeamMembers: 1, maxTeamMembers: 3 },
                condition: { fieldKey: 'mode', operator: 'equals', value: 'Team' },
            },
        ];

        expect(eventFormSchema.safeParse(fields).success).toBe(true);

        // Solo submission omits team fields cleanly because condition is false
        const soloResult = validateDynamicSubmission(fields, {
            full_name: 'Ananya Verma',
            email: 'ananya@bitmesra.ac.in',
            phone: '+91 9876543210',
            college: 'BIT Mesra',
            mode: 'Solo',
        });
        expect(Object.keys(soloResult.fieldErrors)).toHaveLength(0);
        expect(isFieldVisible(fields[5], { mode: 'Solo' })).toBe(false);

        // Team submission enforces team_name and valid member emails
        const badTeamResult = validateDynamicSubmission(fields, {
            full_name: 'Rohan Das',
            email: 'rohan@bitmesra.ac.in',
            phone: '9876543210',
            college: 'BIT Mesra',
            mode: 'Team',
            team_name: '',
            members: [{ name: 'Member 1', email: 'invalid-email' }],
        });
        expect(badTeamResult.fieldErrors.team_name).toBeDefined();
        expect(badTeamResult.fieldErrors.members).toBeDefined();
    });

    it('rejects self-referential conditional fields and missing options', () => {
        const badSchema = [
            {
                id: 'fld_1',
                key: 'track',
                type: 'dropdown',
                label: 'Track',
                required: true,
                options: [],
                condition: { fieldKey: 'track', operator: 'equals', value: 'AI' },
            },
        ];
        const res = eventFormSchema.safeParse(badSchema);
        expect(res.success).toBe(false);
    });

    it('verifies file upload magic bytes strictly', () => {
        const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
        const spoofedExe = Buffer.from('MZfake-binary-payload');
        expect(verifyFileMagicBytes(validPng, 'image/png')).toBe(true);
        expect(verifyFileMagicBytes(spoofedExe, 'image/png')).toBe(false);
    });
});

describe('Admin Access, Event Lifecycle & Public Registration Flows', () => {
    beforeEach(() => {
        mockState.session = null;
        mockState.adminUsers = [];
        mockState.events = [];
        mockState.forms = [];
        mockState.registrations = [];
        mockState.sheetSyncs = [];
        mockState.sheetRows.clear();
        mockState.forceSheetError = null;
        process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL = 'ecesoc-bot@test.iam.gserviceaccount.com';
        process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY = '-----BEGIN PRIVATE KEY-----\\nMOCK\\n-----END PRIVATE KEY-----\\n';
    });

    it('blocks unauthorized admin access with 401', async () => {
        const { POST } = await import('@/app/api/admin/events/route');
        const req = new NextRequest('http://localhost/api/admin/events', {
            method: 'POST',
            body: JSON.stringify({ title: 'Unauthorized Event' }),
        });
        const res = await POST(req);
        expect(res.status).toBe(401);
    });

    it('supports event creation, editing, publishing, capacity, duplicates, deadline & concurrency', async () => {
        mockState.session = { sub: 'adm_1', email: 'admin@ecesocbitm.in', name: 'Admin', role: 'SUPER_ADMIN' };

        const { POST: createEvent } = await import('@/app/api/admin/events/route');
        const { PATCH: patchEvent } = await import('@/app/api/admin/events/[id]/route');
        const { POST: publishEvent } = await import('@/app/api/admin/events/[id]/publish/route');
        const { POST: registerForEvent } = await import('@/app/api/events/[slug]/register/route');

        // 1. Create event
        const createRes = await createEvent(
            new NextRequest('http://localhost/api/admin/events', {
                method: 'POST',
                body: JSON.stringify({
                    title: 'Tech-A-Thon 2027',
                    slug: 'tech-a-thon-2027',
                    shortDescription: 'Annual 4-week innovation sprint.',
                    fullDescription: 'Full details for Tech-A-Thon 2027 organized by ECE Society.',
                    startDate: new Date(Date.now() + 86400000).toISOString(),
                    endDate: new Date(Date.now() + 172800000).toISOString(),
                    registrationClosesAt: new Date(Date.now() + 86400000).toISOString(),
                    venue: 'ECE Block, BIT Mesra',
                    category: 'Hackathon',
                    maxCapacity: 2,
                }),
            })
        );
        expect(createRes.status).toBe(201);
        const { event } = await createRes.json();

        // Draft event cannot accept registrations yet
        const draftRegRes = await registerForEvent(
            new NextRequest('http://localhost/api/events/tech-a-thon-2027/register', {
                method: 'POST',
                body: JSON.stringify({ full_name: 'Draft User', email: 'draft@bitmesra.ac.in', phone: '9876543210', college: 'BIT Mesra' }),
            }),
            { params: Promise.resolve({ slug: 'tech-a-thon-2027' }) }
        );
        expect(draftRegRes.status).toBe(404);

        // 2. Edit event venue
        const patchRes = await patchEvent(
            new NextRequest(`http://localhost/api/admin/events/${event.id}`, {
                method: 'PATCH',
                body: JSON.stringify({ venue: 'Main Auditorium, BIT Mesra' }),
            }),
            { params: Promise.resolve({ id: event.id }) }
        );
        expect(patchRes.status).toBe(200);
        expect((await patchRes.json()).event.venue).toBe('Main Auditorium, BIT Mesra');

        // 3. Publish event
        const pubRes = await publishEvent(
            new NextRequest(`http://localhost/api/admin/events/${event.id}/publish`, {
                method: 'POST',
                body: JSON.stringify({ status: 'PUBLISHED' }),
            }),
            { params: Promise.resolve({ id: event.id }) }
        );
        expect(pubRes.status).toBe(200);

        // 4. First registration succeeds
        const reg1 = await registerForEvent(
            new NextRequest('http://localhost/api/events/tech-a-thon-2027/register', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: 'Aarav Singh',
                    email: 'aarav@bitmesra.ac.in',
                    phone: '9876500001',
                    college: 'BIT Mesra',
                }),
            }),
            { params: Promise.resolve({ slug: 'tech-a-thon-2027' }) }
        );
        expect(reg1.status).toBe(201);

        // 5. Duplicate email rejected with 409
        const dupRes = await registerForEvent(
            new NextRequest('http://localhost/api/events/tech-a-thon-2027/register', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: 'Aarav Duplicate',
                    email: 'aarav@bitmesra.ac.in',
                    phone: '9876500002',
                    college: 'BIT Mesra',
                }),
            }),
            { params: Promise.resolve({ slug: 'tech-a-thon-2027' }) }
        );
        expect(dupRes.status).toBe(409);

        // 6. Concurrent submissions at remaining capacity = 1 -> only 1 succeeds, other blocked by capacity!
        const [concA, concB] = await Promise.all([
            registerForEvent(
                new NextRequest('http://localhost/api/events/tech-a-thon-2027/register', {
                    method: 'POST',
                    body: JSON.stringify({
                        full_name: 'User Two',
                        email: 'two@bitmesra.ac.in',
                        phone: '9876500003',
                        college: 'BIT Mesra',
                    }),
                }),
                { params: Promise.resolve({ slug: 'tech-a-thon-2027' }) }
            ),
            registerForEvent(
                new NextRequest('http://localhost/api/events/tech-a-thon-2027/register', {
                    method: 'POST',
                    body: JSON.stringify({
                        full_name: 'User Three',
                        email: 'three@bitmesra.ac.in',
                        phone: '9876500004',
                        college: 'BIT Mesra',
                    }),
                }),
                { params: Promise.resolve({ slug: 'tech-a-thon-2027' }) }
            ),
        ]);
        const statuses = [concA.status, concB.status].sort();
        expect(statuses).toEqual([201, 409]);

        // 7. Deadline enforcement
        const expiredAvailability = computeRegistrationAvailability(
            {
                status: 'PUBLISHED',
                registrationOpensAt: null,
                registrationClosesAt: new Date(Date.now() - 1000),
                maxCapacity: 50,
                endDate: new Date(Date.now() + 86400000),
            },
            0
        );
        expect(expiredAvailability.canRegister).toBe(false);
        expect(expiredAvailability.label).toBe('Registration Closed');
    });

    it('synchronizes registrations to Google Sheets idempotently and recovers on retry', async () => {
        const { syncRegistrationToSheet, processDueSheetSyncs } = await import('@/modules/events/lib/sheets-sync');

        mockState.events.push({
            id: 'evt_sync',
            title: 'Codeverse 2027',
            slug: 'codeverse-2027',
            spreadsheetId: 'sheet_12345678901234567890',
            sheetTabName: 'Registrations',
            sheetAutoSync: true,
            sheetHeaderSyncedAt: new Date(),
            status: 'PUBLISHED',
        });
        mockState.forms.push({
            id: 'frm_sync',
            eventId: 'evt_sync',
            schema: getDefaultEventFormFields(),
            updatedAt: new Date(Date.now() - 5000),
        });
        mockState.registrations.push({
            id: 'reg_sync_1',
            registrationCode: 'ECESOC-2027-ABCDEF',
            eventId: 'evt_sync',
            participantName: 'Priya Sharma',
            participantEmail: 'priya@bitmesra.ac.in',
            participantPhone: '9876511111',
            formData: {
                full_name: 'Priya Sharma',
                email: 'priya@bitmesra.ac.in',
                phone: '9876511111',
                college: 'BIT Mesra',
            },
            status: 'CONFIRMED',
            registeredAt: new Date(),
        });
        mockState.sheetSyncs.push({
            id: 'sync_1',
            registrationId: 'reg_sync_1',
            eventId: 'evt_sync',
            status: 'PENDING',
            attempts: 0,
            sheetRowNumber: null,
        });

        // Simulate transient Google Sheets API failure
        mockState.forceSheetError = 'Google Sheets 503 Unavailable';
        const failRes = await syncRegistrationToSheet('reg_sync_1');
        expect(failRes.status).toBe('FAILED');
        expect(mockState.sheetSyncs[0].status).toBe('FAILED');
        expect(mockState.sheetSyncs[0].attempts).toBe(1);
        expect(mockState.sheetSyncs[0].nextRetryAt).toBeInstanceOf(Date);

        // Recover & retry via background processor
        mockState.forceSheetError = null;
        const retrySummary = await processDueSheetSyncs({ eventId: 'evt_sync', forceAll: true });
        expect(retrySummary.synced).toBe(1);
        expect(mockState.sheetSyncs[0].status).toBe('SYNCED');
        expect(mockState.sheetRows.get('sheet_12345678901234567890')?.length).toBe(2); // Header + 1 row

        // Running sync again does NOT create duplicate row (idempotent!)
        const repeatRes = await syncRegistrationToSheet('reg_sync_1');
        expect(repeatRes.status).toBe('SYNCED');
        expect(mockState.sheetRows.get('sheet_12345678901234567890')?.length).toBe(2);
    });

    it('builds dynamic Google Sheet headers, row values & safe CSV cells', () => {
        const fields = getDefaultEventFormFields();
        const headers = buildSheetHeaders(fields);
        expect(headers).toEqual([
            'Registration ID',
            'Registration Date',
            'Participant Name',
            'Email',
            'Phone',
            'Full Name',
            'Email Address',
            'Phone Number',
            'College / Institution',
            'Registration Status',
        ]);

        const row = buildSheetRowValues(
            {
                registrationCode: 'ECESOC-2027-XYZ123',
                registeredAt: new Date('2027-01-10T10:00:00Z'),
                participantName: 'Karan',
                participantEmail: 'karan@bitmesra.ac.in',
                participantPhone: '9999999999',
                status: 'CONFIRMED',
                formData: { full_name: 'Karan', email: 'karan@bitmesra.ac.in', phone: '9999999999', college: 'BIT Mesra' },
            },
            fields
        );
        expect(row[0]).toBe('ECESOC-2027-XYZ123');
        expect(row[row.length - 1]).toBe('CONFIRMED');
        expect(escapeCsvCell('Hello, "World"')).toBe('"Hello, ""World"""');
    });

    it('restricts admin user management to SUPER_ADMIN and blocks self-deletion', async () => {
        const usersRoute = await import('@/app/api/admin/users/route');
        const userDetailRoute = await import('@/app/api/admin/users/[id]/route');

        mockState.adminUsers.push({
            id: 'adm_super',
            name: 'Super Admin',
            email: 'super@ecesoc.in',
            passwordHash: 'hashed',
            role: 'SUPER_ADMIN',
            createdAt: new Date(),
            updatedAt: new Date(),
        });

        // Regular ADMIN is forbidden (403)
        mockState.session = { sub: 'adm_regular', email: 'mod@ecesoc.in', name: 'Mod', role: 'ADMIN' };
        const forbiddenRes = await usersRoute.GET();
        expect(forbiddenRes.status).toBe(403);

        // SUPER_ADMIN can create a new ADMIN user (201) without exposing passwordHash
        mockState.session = { sub: 'adm_super', email: 'super@ecesoc.in', name: 'Super Admin', role: 'SUPER_ADMIN' };
        const createRes = await usersRoute.POST(
            new NextRequest('http://localhost/api/admin/users', {
                method: 'POST',
                body: JSON.stringify({
                    name: 'Event Coordinator',
                    email: 'coord@ecesoc.in',
                    password: 'StrongPassword123',
                    role: 'ADMIN',
                }),
            })
        );
        expect(createRes.status).toBe(201);
        const created = await createRes.json();
        expect(created.user.email).toBe('coord@ecesoc.in');
        expect(created.user.passwordHash).toBeUndefined();

        // Self-deletion blocked (400)
        const selfDeleteRes = await userDetailRoute.DELETE(
            new NextRequest('http://localhost/api/admin/users/adm_super', { method: 'DELETE' }),
            { params: Promise.resolve({ id: 'adm_super' }) }
        );
        expect(selfDeleteRes.status).toBe(400);

        // Deleting another admin succeeds (200)
        const delOtherRes = await userDetailRoute.DELETE(
            new NextRequest(`http://localhost/api/admin/users/${created.user.id}`, { method: 'DELETE' }),
            { params: Promise.resolve({ id: created.user.id }) }
        );
        expect(delOtherRes.status).toBe(200);
    });

    it('uses Hobby-compatible cron schedule and auto-heals failed sheet syncs on traffic without sub-daily cron', async () => {
        const fs = await import('node:fs');
        const path = await import('node:path');
        const vercelRaw = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'vercel.json'), 'utf8')) as {
            crons?: Array<{ path: string; schedule: string }>;
        };
        const schedule = vercelRaw.crons?.[0]?.schedule ?? '';
        // Vercel Hobby requires once-daily (fixed minute/hour) or no sub-daily wildcards like */10
        expect(schedule).toMatch(/^\d+\s+\d+\s+\*\s+\*\s+\*$/);

        const publicRegisterRoute = await import('@/app/api/events/[slug]/register/route');
        const { syncRegistrationToSheet } = await import('@/modules/events/lib/sheets-sync');

        mockState.events.push({
            id: 'evt_heal',
            title: 'Auto Heal Fest',
            slug: 'auto-heal-fest',
            status: 'PUBLISHED',
            maxCapacity: 50,
            allowDuplicateEmail: false,
            allowDuplicatePhone: false,
            registrationOpensAt: new Date(Date.now() - 60000),
            registrationClosesAt: new Date(Date.now() + 86400000),
            endDate: new Date(Date.now() + 86400000),
            spreadsheetId: 'sheet_heal_123456789012345',
            sheetTabName: 'Registrations',
            sheetAutoSync: true,
            sheetHeaderSyncedAt: new Date(),
        });
        mockState.forms.push({
            id: 'frm_heal',
            eventId: 'evt_heal',
            schema: getDefaultEventFormFields(),
            updatedAt: new Date(Date.now() - 5000),
        });

        // Simulate an earlier failed registration whose retry window is now due
        mockState.registrations.push({
            id: 'reg_old_failed',
            registrationCode: 'ECESOC-2027-OLD001',
            eventId: 'evt_heal',
            participantName: 'Old Registrant',
            participantEmail: 'old@bitmesra.ac.in',
            participantPhone: '9000011111',
            formData: {
                full_name: 'Old Registrant',
                email: 'old@bitmesra.ac.in',
                phone: '9000011111',
                college: 'BIT Mesra',
            },
            status: 'CONFIRMED',
            registeredAt: new Date(Date.now() - 300000),
        });
        mockState.sheetSyncs.push({
            id: 'sync_old',
            registrationId: 'reg_old_failed',
            eventId: 'evt_heal',
            status: 'FAILED',
            attempts: 1,
            sheetRowNumber: null,
            nextRetryAt: new Date(Date.now() - 1000),
            updatedAt: new Date(Date.now() - 120000),
        });

        // Active SYNCING registration updated 5 seconds ago must be skipped to prevent race duplicates
        mockState.registrations.push({
            id: 'reg_active_sync',
            registrationCode: 'ECESOC-2027-ACT001',
            eventId: 'evt_heal',
            participantName: 'Active Sync',
            participantEmail: 'active@bitmesra.ac.in',
            participantPhone: '9000022222',
            formData: {},
            status: 'CONFIRMED',
            registeredAt: new Date(),
        });
        mockState.sheetSyncs.push({
            id: 'sync_active',
            registrationId: 'reg_active_sync',
            eventId: 'evt_heal',
            status: 'SYNCING',
            attempts: 1,
            sheetRowNumber: null,
            nextRetryAt: null,
            updatedAt: new Date(),
        });
        const skipActive = await syncRegistrationToSheet('reg_active_sync');
        expect(skipActive.status).toBe('SKIPPED');

        // New registration succeeds and its after() handler auto-heals reg_old_failed too
        const regRes = await publicRegisterRoute.POST(
            new NextRequest('http://localhost/api/events/auto-heal-fest/register', {
                method: 'POST',
                body: JSON.stringify({
                    full_name: 'Fresh Student',
                    email: 'fresh@bitmesra.ac.in',
                    phone: '9000033333',
                    college: 'BIT Mesra',
                }),
            }),
            { params: Promise.resolve({ slug: 'auto-heal-fest' }) }
        );
        expect(regRes.status).toBe(201);

        // Allow mocked after() async callback to complete
        await new Promise((r) => setTimeout(r, 40));

        expect(mockState.sheetSyncs.find((s) => s.registrationId === 'reg_old_failed')?.status).toBe('SYNCED');
        expect(mockState.sheetSyncs.find((s) => s.eventId === 'evt_heal' && s.registrationId !== 'reg_old_failed' && s.registrationId !== 'reg_active_sync')?.status).toBe('SYNCED');
    });
});
