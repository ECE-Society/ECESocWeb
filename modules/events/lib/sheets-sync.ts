import { google, sheets_v4 } from 'googleapis';
import { prisma } from '@/lib/db';
import type { FormFieldDefinition } from './form-schema';

export function getServiceAccountConfig() {
    const email = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim();
    const rawKey = process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY;
    const privateKey = rawKey ? rawKey.replace(/\\n/g, '\n') : undefined;

    return {
        configured: Boolean(email && privateKey),
        email: email || null,
        privateKey: privateKey || null,
    };
}

export function extractSpreadsheetId(input: string): string | null {
    const trimmed = input.trim();
    if (!trimmed) return null;

    const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
    if (urlMatch?.[1]) return urlMatch[1];

    if (/^[a-zA-Z0-9-_]{20,}$/.test(trimmed)) {
        return trimmed;
    }
    return null;
}

function getSheetsClient(scopes: string[] = ['https://www.googleapis.com/auth/spreadsheets']) {
    const { configured, email, privateKey } = getServiceAccountConfig();
    if (!configured || !email || !privateKey) {
        throw new Error(
            'Google Sheets service account is not configured. Set GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY in environment variables.'
        );
    }

    const auth = new google.auth.JWT({
        email,
        key: privateKey,
        scopes,
    });

    return {
        sheets: google.sheets({ version: 'v4', auth }),
        drive: google.drive({ version: 'v3', auth }),
    };
}

/**
 * Generates dynamic header columns based on the event's registration form schema.
 */
export function buildSheetHeaders(fields: FormFieldDefinition[]): string[] {
    const dynamicHeaders = fields.map((f) => f.label);
    return [
        'Registration ID',
        'Registration Date',
        'Participant Name',
        'Email',
        'Phone',
        ...dynamicHeaders,
        'Registration Status',
    ];
}

function formatCellValue(value: unknown): string {
    if (value === undefined || value === null) return '';
    if (Array.isArray(value)) {
        if (value.length === 0) return '';
        if (typeof value[0] === 'object' && value[0] !== null) {
            return value
                .map((m: Record<string, unknown>, idx) => {
                    const name = m.name ?? '';
                    const email = m.email ?? '';
                    const phone = m.phone ? `, ${m.phone}` : '';
                    return `${idx + 1}. ${name} (${email}${phone})`;
                })
                .join(' | ');
        }
        return value.join(', ');
    }
    if (typeof value === 'object' && value !== null && 'url' in value) {
        const obj = value as { url?: string; filename?: string };
        return obj.url || obj.filename || '';
    }
    return String(value);
}

export function buildSheetRowValues(
    registration: {
        registrationCode: string;
        registeredAt: Date;
        participantName: string;
        participantEmail: string;
        participantPhone: string | null;
        status: string;
        formData: unknown;
    },
    fields: FormFieldDefinition[]
): string[] {
    const data = (registration.formData && typeof registration.formData === 'object'
        ? registration.formData
        : {}) as Record<string, unknown>;

    const dynamicCells = fields.map((f) => formatCellValue(data[f.key]));

    return [
        registration.registrationCode,
        registration.registeredAt.toISOString(),
        registration.participantName,
        registration.participantEmail,
        registration.participantPhone || '',
        ...dynamicCells,
        registration.status,
    ];
}

/**
 * Ensures the target sheet tab exists and Row 1 headers match the event form schema.
 */
export async function ensureSpreadsheetHeaders(
    sheets: sheets_v4.Sheets,
    spreadsheetId: string,
    tabName: string,
    headers: string[]
) {
    const meta = await sheets.spreadsheets.get({ spreadsheetId });
    const existingSheet = meta.data.sheets?.find((s) => s.properties?.title === tabName);

    if (!existingSheet) {
        await sheets.spreadsheets.batchUpdate({
            spreadsheetId,
            requestBody: {
                requests: [{ addSheet: { properties: { title: tabName } } }],
            },
        });
    }

    await sheets.spreadsheets.values.update({
        spreadsheetId,
        range: `'${tabName}'!A1`,
        valueInputOption: 'RAW',
        requestBody: { values: [headers] },
    });
}

/**
 * Connects an existing spreadsheet (verified via service account) or creates a new spreadsheet
 * and writes initial headers.
 */
export async function connectEventSpreadsheet(options: {
    eventId: string;
    spreadsheetInput?: string;
    createNew?: boolean;
    tabName?: string;
}) {
    const event = await prisma.event.findUnique({
        where: { id: options.eventId },
        include: { form: true },
    });
    if (!event) throw new Error('Event not found.');

    const fields = (Array.isArray(event.form?.schema) ? event.form?.schema : []) as FormFieldDefinition[];
    const tabName = (options.tabName || event.sheetTabName || 'Registrations').trim();
    const headers = buildSheetHeaders(fields);

    const { sheets } = getSheetsClient([
        'https://www.googleapis.com/auth/spreadsheets',
        ...(options.createNew ? ['https://www.googleapis.com/auth/drive.file'] : []),
    ]);

    let spreadsheetId: string | null = null;
    let spreadsheetUrl: string | null = null;

    if (options.createNew) {
        const created = await sheets.spreadsheets.create({
            requestBody: {
                properties: { title: `${event.title} Registrations` },
                sheets: [{ properties: { title: tabName } }],
            },
        });
        spreadsheetId = created.data.spreadsheetId || null;
        spreadsheetUrl = created.data.spreadsheetUrl || (spreadsheetId ? `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit` : null);
    } else if (options.spreadsheetInput) {
        spreadsheetId = extractSpreadsheetId(options.spreadsheetInput);
        if (!spreadsheetId) {
            throw new Error('Invalid Google Spreadsheet URL or ID.');
        }
        spreadsheetUrl = `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`;
    }

    if (!spreadsheetId) {
        throw new Error('Provide a Google Sheet URL/ID or choose to create a new sheet.');
    }

    await ensureSpreadsheetHeaders(sheets, spreadsheetId, tabName, headers);

    const updatedEvent = await prisma.event.update({
        where: { id: event.id },
        data: {
            spreadsheetId,
            spreadsheetUrl,
            sheetTabName: tabName,
            sheetHeaderSyncedAt: new Date(),
        },
    });

    // Mark any SKIPPED sync records as PENDING now that a spreadsheet is connected
    await prisma.sheetSync.updateMany({
        where: { eventId: event.id, status: 'SKIPPED' },
        data: { status: 'PENDING', nextRetryAt: new Date(), lastError: null },
    });

    return updatedEvent;
}

function computeNextRetryDate(attempts: number): Date {
    const minutes = Math.min(60, Math.pow(2, Math.max(0, attempts - 1)) * 2); // 2m, 4m, 8m, 16m, 32m, 60m
    return new Date(Date.now() + minutes * 60 * 1000);
}

/**
 * Idempotently syncs a single registration to its event's Google Sheet.
 * Never throws unhandled rejections; always persists sync status & error details in DB.
 */
export async function syncRegistrationToSheet(registrationId: string): Promise<{
    status: 'SYNCED' | 'FAILED' | 'SKIPPED';
    error?: string;
}> {
    const registration = await prisma.registration.findUnique({
        where: { id: registrationId },
        include: {
            event: { include: { form: true } },
            sheetSync: true,
        },
    });

    if (!registration) {
        return { status: 'FAILED', error: 'Registration not found.' };
    }

    const { event, sheetSync } = registration;
    if (sheetSync?.status === 'SYNCED' && sheetSync.sheetRowNumber) {
        return { status: 'SYNCED' };
    }

    // Prevent concurrent after() workers from racing on the same in-flight registration sync
    const STALE_SYNCING_MS = 2 * 60 * 1000;
    if (
        sheetSync?.status === 'SYNCING' &&
        sheetSync.updatedAt &&
        Date.now() - sheetSync.updatedAt.getTime() < STALE_SYNCING_MS
    ) {
        return { status: 'SKIPPED' };
    }

    if (!event.spreadsheetId || !event.sheetAutoSync) {
        await prisma.sheetSync.upsert({
            where: { registrationId },
            create: {
                registrationId,
                eventId: event.id,
                status: 'SKIPPED',
                lastError: event.spreadsheetId ? 'Auto-sync disabled.' : 'No Google Sheet connected.',
            },
            update: {
                status: 'SKIPPED',
                lastError: event.spreadsheetId ? 'Auto-sync disabled.' : 'No Google Sheet connected.',
            },
        });
        return { status: 'SKIPPED' };
    }

    const nextAttempts = (sheetSync?.attempts ?? 0) + 1;

    await prisma.sheetSync.upsert({
        where: { registrationId },
        create: {
            registrationId,
            eventId: event.id,
            status: 'SYNCING',
            attempts: nextAttempts,
        },
        update: {
            status: 'SYNCING',
            attempts: nextAttempts,
        },
    });

    try {
        const { sheets } = getSheetsClient(['https://www.googleapis.com/auth/spreadsheets']);
        const fields = (Array.isArray(event.form?.schema) ? event.form?.schema : []) as FormFieldDefinition[];
        const tabName = event.sheetTabName || 'Registrations';
        const headers = buildSheetHeaders(fields);

        if (!event.sheetHeaderSyncedAt || event.form?.updatedAt && event.form.updatedAt > event.sheetHeaderSyncedAt) {
            await ensureSpreadsheetHeaders(sheets, event.spreadsheetId, tabName, headers);
            await prisma.event.update({
                where: { id: event.id },
                data: { sheetHeaderSyncedAt: new Date() },
            });
        }

        // Idempotency guard: check Column A for existing Registration ID before appending
        const existingColA = await sheets.spreadsheets.values.get({
            spreadsheetId: event.spreadsheetId,
            range: `'${tabName}'!A:A`,
        });

        const rows = existingColA.data.values || [];
        const existingRowIndex = rows.findIndex((r) => r?.[0] === registration.registrationCode);
        const rowValues = buildSheetRowValues(registration, fields);

        let finalRowNumber: number;
        if (existingRowIndex >= 0) {
            finalRowNumber = existingRowIndex + 1;
            await sheets.spreadsheets.values.update({
                spreadsheetId: event.spreadsheetId,
                range: `'${tabName}'!A${finalRowNumber}`,
                valueInputOption: 'RAW',
                requestBody: { values: [rowValues] },
            });
        } else {
            const appendRes = await sheets.spreadsheets.values.append({
                spreadsheetId: event.spreadsheetId,
                range: `'${tabName}'!A:A`,
                valueInputOption: 'RAW',
                insertDataOption: 'INSERT_ROWS',
                requestBody: { values: [rowValues] },
            });
            const updatedRange = appendRes.data.updates?.updatedRange || '';
            const rowMatch = updatedRange.match(/![A-Z]+(\d+)/);
            finalRowNumber = rowMatch?.[1] ? Number(rowMatch[1]) : rows.length + 1;
        }

        await prisma.sheetSync.update({
            where: { registrationId },
            data: {
                status: 'SYNCED',
                sheetRowNumber: finalRowNumber,
                lastError: null,
                nextRetryAt: null,
                syncedAt: new Date(),
            },
        });

        return { status: 'SYNCED' };
    } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown Google Sheets error';
        await prisma.sheetSync.update({
            where: { registrationId },
            data: {
                status: 'FAILED',
                lastError: message.slice(0, 1000),
                nextRetryAt: computeNextRetryDate(nextAttempts),
            },
        });
        return { status: 'FAILED', error: message };
    }
}

/**
 * Retries all due PENDING or FAILED SheetSync rows (and recovers stale SYNCING rows).
 */
export async function processDueSheetSyncs(options: { eventId?: string; forceAll?: boolean; limit?: number } = {}) {
    const now = new Date();
    const staleSyncCutoff = new Date(now.getTime() - 3 * 60 * 1000);
    const dueSyncs = await prisma.sheetSync.findMany({
        where: {
            ...(options.eventId ? { eventId: options.eventId } : {}),
            ...(options.forceAll
                ? { status: { in: ['PENDING', 'FAILED', 'SYNCING'] } }
                : {
                      OR: [
                          {
                              status: { in: ['PENDING', 'FAILED'] },
                              attempts: { lt: 8 },
                              AND: [{ OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }] }],
                          },
                          {
                              status: 'SYNCING',
                              updatedAt: { lte: staleSyncCutoff },
                              attempts: { lt: 8 },
                          },
                      ],
                  }),
        },
        orderBy: { createdAt: 'asc' },
        take: options.limit ?? 25,
    });

    const summary = { processed: 0, synced: 0, failed: 0, skipped: 0 };

    for (const item of dueSyncs) {
        summary.processed++;
        const res = await syncRegistrationToSheet(item.registrationId);
        if (res.status === 'SYNCED') summary.synced++;
        else if (res.status === 'FAILED') summary.failed++;
        else summary.skipped++;
    }

    return summary;
}
