import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight, Calendar, MapPin, Users } from 'lucide-react';
import { getPublicEvents, type PublicRegistrationAvailability } from '../lib/event-queries';

function formatShortDate(date: Date) {
    return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    }).format(date);
}

function StatusBadge({ availability }: { availability: PublicRegistrationAvailability }) {
    const styles: Record<PublicRegistrationAvailability['state'], string> = {
        REGISTER_NOW: 'border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#2DD4BF]',
        OPENS_SOON: 'border-amber-400/40 bg-amber-400/10 text-amber-300',
        FULL: 'border-orange-400/40 bg-orange-400/10 text-orange-300',
        CLOSED: 'border-white/15 bg-white/5 text-neutral-300',
        COMPLETED: 'border-white/15 bg-white/5 text-neutral-300',
        CANCELLED: 'border-red-400/40 bg-red-500/10 text-red-300',
    };

    return (
        <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-[0.2em] border ${styles[availability.state]}`}
        >
            {availability.state === 'REGISTER_NOW' && (
                <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse" />
            )}
            {availability.label}
        </span>
    );
}

export async function LiveEventsSection() {
    const events = await getPublicEvents();

    if (events.length === 0) {
        return null;
    }

    return (
        <section className="relative px-6 md:px-12 lg:px-20 pt-6 pb-16 max-w-[1600px] mx-auto">
            <div className="mb-12 text-center flex flex-col items-center gap-5">
                <span className="text-[#2DD4BF] font-black tracking-[0.3em] uppercase text-xs">
                    Live Portal
                </span>
                <h2 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight font-headline">
                    Upcoming &amp; Open <br />
                    <span className="text-[#2DD4BF]">Registrations</span>
                </h2>
                <p className="text-neutral-300 text-lg md:text-xl leading-relaxed font-medium max-w-2xl">
                    Register directly for official ECE Society events, hackathons, and hands-on workshops.
                </p>
            </div>

            <div className="focus-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
                {events.map((ev) => (
                    <Link
                        key={ev.id}
                        href={`/events/${ev.slug}`}
                        className="group relative overflow-hidden rounded-[2.5rem] border border-white/10 bg-[#111]/85 backdrop-blur-md transition-all duration-200 hover:border-[#2DD4BF]/45 hover:-translate-y-1.5 hover:shadow-[0_0_60px_-15px_rgba(45,212,191,0.3)] flex flex-col"
                    >
                        <div className="relative aspect-[16/10] w-full overflow-hidden shimmer-surface border-b border-white/10">
                            {ev.bannerUrl || ev.posterUrl ? (
                                <Image
                                    src={ev.bannerUrl || ev.posterUrl || ''}
                                    alt={ev.title}
                                    fill
                                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                                />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#161616] to-[#0b0b0b]">
                                    <span className="font-headline text-2xl font-black uppercase tracking-wider text-white/15">
                                        {ev.category}
                                    </span>
                                </div>
                            )}
                            <div className="absolute top-4 left-4 z-10">
                                <span className="px-3 py-1 rounded-full bg-black/75 backdrop-blur-md border border-white/10 text-[10px] font-bold uppercase tracking-widest text-neutral-200">
                                    {ev.category}
                                </span>
                            </div>
                            <div className="absolute top-4 right-4 z-10">
                                <StatusBadge availability={ev.availability} />
                            </div>
                        </div>

                        <div className="p-7 md:p-8 flex flex-col flex-1 gap-4">
                            <h3 className="text-2xl md:text-3xl font-black uppercase tracking-tight text-white group-hover:text-[#2DD4BF] transition-colors font-headline">
                                {ev.title}
                            </h3>
                            <p className="text-sm text-neutral-300 leading-relaxed line-clamp-3">
                                {ev.shortDescription}
                            </p>

                            <div className="flex flex-wrap gap-3 text-xs text-neutral-300 pt-2">
                                <span className="inline-flex items-center gap-1.5">
                                    <Calendar className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                    {formatShortDate(ev.startDate)}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                    {ev.venue}
                                </span>
                                {ev.maxCapacity && (
                                    <span className="inline-flex items-center gap-1.5">
                                        <Users className="w-3.5 h-3.5 text-[#2DD4BF]" />
                                        {ev.confirmedCount}/{ev.maxCapacity}
                                    </span>
                                )}
                            </div>

                            <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between text-xs font-black uppercase tracking-[0.18em] text-[#2DD4BF]">
                                <span>{ev.availability.canRegister ? 'Register Now' : 'View Event Details'}</span>
                                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                            </div>
                        </div>
                    </Link>
                ))}
            </div>
        </section>
    );
}
