import { NextRequest, NextResponse } from 'next/server';
import { processDueSheetSyncs } from '@/modules/events/lib/sheets-sync';

async function handleCron(req: NextRequest) {
    const cronSecret = process.env.CRON_SECRET;
    if (cronSecret) {
        const authHeader = req.headers.get('authorization');
        if (authHeader !== `Bearer ${cronSecret}`) {
            return NextResponse.json({ error: 'Unauthorized cron request.' }, { status: 401 });
        }
    } else if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'CRON_SECRET is not configured.' }, { status: 500 });
    }

    const summary = await processDueSheetSyncs({ limit: 50 });
    return NextResponse.json({ ok: true, summary });
}

export async function GET(req: NextRequest) {
    return handleCron(req);
}

export async function POST(req: NextRequest) {
    return handleCron(req);
}
