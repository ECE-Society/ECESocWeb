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
        return {
            title: 'Event Not Found',
            robots: { index: false, follow: false },
        };
    }

    const ogImage = event.bannerUrl || event.posterUrl || '/opengraph-image';
    return {
        title: event.title,
        description: event.shortDescription,
        alternates: {
            canonical: `/events/${event.slug}`,
        },
        openGraph: {
            title: `${event.title} | ECE Society – BIT Mesra`,
            description: event.shortDescription,
            url: `https://www.ecesocbitm.in/events/${event.slug}`,
            images: [{ url: ogImage, alt: event.title }],
        },
        twitter: {
            card: 'summary_large_image',
            title: `${event.title} | ECE Society – BIT Mesra`,
            description: event.shortDescription,
            images: [ogImage],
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

    const eventJsonLd = {
        '@context': 'https://schema.org',
        '@type': 'Event',
        name: event.title,
        description: event.shortDescription,
        startDate: event.startDate.toISOString(),
        endDate: event.endDate.toISOString(),
        eventStatus:
            event.status === 'CANCELLED'
                ? 'https://schema.org/EventCancelled'
                : 'https://schema.org/EventScheduled',
        location: {
            '@type': 'Place',
            name: event.venue,
            address: {
                '@type': 'PostalAddress',
                addressLocality: 'Ranchi',
                addressRegion: 'Jharkhand',
                addressCountry: 'IN',
            },
        },
        organizer: {
            '@type': 'Organization',
            name: 'ECE Society, BIT Mesra',
            url: 'https://www.ecesocbitm.in',
        },
        image:
            event.bannerUrl || event.posterUrl
                ? (event.bannerUrl || event.posterUrl || '').startsWith('http')
                    ? event.bannerUrl || event.posterUrl
                    : `https://www.ecesocbitm.in${event.bannerUrl || event.posterUrl}`
                : 'https://www.ecesocbitm.in/opengraph-image',
        url: `https://www.ecesocbitm.in/events/${event.slug}`,
    };

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(eventJsonLd) }}
            />
            <EventDetailView event={event} />
        </>
    );
}
