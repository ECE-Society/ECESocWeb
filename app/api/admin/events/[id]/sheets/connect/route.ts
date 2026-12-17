import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { connectEventSpreadsheet, getServiceAccountConfig } from '@/modules/events/lib/sheets-sync';

const connectSchema = z.object({
    spreadsheetInput: z.string().trim().optional(),
    createNew: z.boolean().optional().default(false),
    tabName: z.string().trim().min(1).max(60).optional(),
});

export async function POST(
    req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;
        const body = await req.json();
        const parsed = connectSchema.parse(body);

        const config = getServiceAccountConfig();
        if (!config.configured) {
            return NextResponse.json(
                {
                    error: 'Google Service Account credentials are not configured on the server yet.',
                    serviceAccountEmail: null,
                },
                { status: 400 }
            );
        }

        const event = await connectEventSpreadsheet({
            eventId: id,
            spreadsheetInput: parsed.spreadsheetInput,
            createNew: parsed.createNew,
            tabName: parsed.tabName,
        });

        return NextResponse.json({
            event: {
                id: event.id,
                spreadsheetId: event.spreadsheetId,
                spreadsheetUrl: event.spreadsheetUrl,
                sheetTabName: event.sheetTabName,
                sheetHeaderSyncedAt: event.sheetHeaderSyncedAt,
            },
        });
    } catch (err) {
        const msg = err instanceof Error ? err.message : 'Failed to connect spreadsheet.';
        if (err instanceof z.ZodError) return handleApiError(err);
        return NextResponse.json({ error: msg }, { status: 400 });
    }
}
