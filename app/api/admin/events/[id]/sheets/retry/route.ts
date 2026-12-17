import { NextRequest, NextResponse } from 'next/server';
import { requireAdminSession } from '@/lib/auth';
import { handleApiError } from '@/lib/api-utils';
import { processDueSheetSyncs } from '@/modules/events/lib/sheets-sync';

export async function POST(
    _req: NextRequest,
    context: { params: Promise<{ id: string }> }
) {
    try {
        await requireAdminSession();
        const { id } = await context.params;

        const summary = await processDueSheetSyncs({ eventId: id, forceAll: true, limit: 50 });
        return NextResponse.json({ summary });
    } catch (err) {
        return handleApiError(err);
    }
}
