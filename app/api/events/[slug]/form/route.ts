import { NextRequest, NextResponse } from 'next/server';
import { getPublicEventBySlug } from '@/modules/events/lib/event-queries';

export async function GET(
    _req: NextRequest,
    context: { params: Promise<{ slug: string }> }
) {
    const { slug } = await context.params;
    const event = await getPublicEventBySlug(slug);
    if (!event) {
        return NextResponse.json({ error: 'Event not found.' }, { status: 404 });
    }
    return NextResponse.json({
        eventId: event.id,
        slug: event.slug,
        availability: event.availability,
        fields: event.fields,
    });
}
