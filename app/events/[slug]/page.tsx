import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { getPublicEventBySlug } from '@/modules/events/lib/event-queries';
import { EventDetailView } from '@/modules/events/components/event-detail-view';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
    params,
}: {
    params: Promise<{ slug: string }>;
}): Promise<Metadata> {
    const { slug } = await params;
    const event = await getPublicEventBySlug(slug);
    if (!event) {
        return { title: 'Event Not Found | ECE Society – BIT Mesra' };
    }
    return {
        title: `${event.title} | ECE Society – BIT Mesra`,
        description: event.shortDescription,
        openGraph: {
            title: `${event.title} | ECE Society – BIT Mesra`,
            description: event.shortDescription,
            images: event.bannerUrl || event.posterUrl ? [event.bannerUrl || event.posterUrl || ''] : undefined,
        },
    };
}

export default async function EventDetailPage({
    params,
}: {
    params: Promise<{ slug: string }>;
}) {
    const { slug } = await params;
    const event = await getPublicEventBySlug(slug);

    if (!event) {
        notFound();
    }

    return <EventDetailView event={event} />;
}
