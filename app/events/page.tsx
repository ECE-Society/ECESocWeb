import type { Metadata } from 'next';
import { EventsHero } from '@/modules/events/components/events-hero';
import { LiveEventsSection } from '@/modules/events/components/live-events-section';
import { FlagshipCard } from '@/modules/events/components/flagship-card';
import { EventGrid } from '@/modules/events/components/event-grid';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
    title: 'Events & Workshops',
    description:
        'Explore all ECE Society events, hackathons, and workshops at BIT Mesra — register for upcoming live events or browse past editions.',
    alternates: {
        canonical: '/events',
    },
    openGraph: {
        title: 'Events & Workshops | ECE Society – BIT Mesra',
        description:
            'Register for upcoming BIT Mesra ECE Society events, hackathons like Tech-A-Thon, and hands-on workshops.',
        url: 'https://www.ecesocbitm.in/events',
    },
};

export default function EventsPage() {
    return (
        <main className="min-h-screen bg-[#080808] text-white overflow-x-hidden">
            {/* Ambient glows */}
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#2DD4BF]/5 rounded-full blur-[160px]" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[140px]" />
            </div>

            {/* Hero */}
            <EventsHero />

            {/* Live & Upcoming DB Events */}
            <LiveEventsSection />

            {/* Preserved Flagship Showcase */}
            <section className="relative px-6 md:px-12 lg:px-20 pt-10 md:pt-16 lg:pt-20 pb-16 max-w-[1600px] mx-auto">
                <FlagshipCard />
            </section>

            {/* Preserved Past Events & Workshops archive grid */}
            <section className="relative px-6 md:px-12 lg:px-20 pb-40 max-w-[1600px] mx-auto">
                <EventGrid />
            </section>
        </main>
    );
}
