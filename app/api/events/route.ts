import { NextResponse } from 'next/server';
import { getPublicEvents } from '@/modules/events/lib/event-queries';

export async function GET() {
    const events = await getPublicEvents();
    return NextResponse.json({ events });
}
