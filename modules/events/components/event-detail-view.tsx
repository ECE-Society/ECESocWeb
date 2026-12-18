import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, Calendar, Clock, Mail, MapPin, Phone, ShieldCheck, Users } from 'lucide-react';
import { DynamicRegistrationForm } from './dynamic-registration-form';
import type { PublicRegistrationAvailability } from '../lib/event-queries';
import type { FormFieldDefinition } from '../lib/form-schema';

interface EventDetailViewProps {
    event: {
        id: string;
        title: string;
        slug: string;
        shortDescription: string;
        fullDescription: string;
        posterUrl: string | null;
        bannerUrl: string | null;
        startDate: Date;
        endDate: Date;
        venue: string;
        category: string;
        registrationOpensAt: Date | null;
        registrationClosesAt: Date | null;
        maxCapacity: number | null;
        guidelines: string | null;
        contactName: string | null;
        contactEmail: string | null;
        contactPhone: string | null;
        confirmedCount: number;
        availability: PublicRegistrationAvailability;
        fields: FormFieldDefinition[];
    };
}

function formatDateTime(date: Date) {
    return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(date);
}

export function EventDetailView({ event }: EventDetailViewProps) {
    const heroImage = event.bannerUrl || event.posterUrl;

    return (
        <main className="min-h-screen bg-[#080808] text-white pt-28 pb-28 px-4 sm:px-8 lg:px-12 relative overflow-hidden">
            <div className="fixed inset-0 pointer-events-none overflow-hidden">
                <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-[#2DD4BF]/5 rounded-full blur-[160px]" />
                <div className="absolute bottom-[-20%] right-[-10%] w-[500px] h-[500px] bg-purple-600/5 rounded-full blur-[140px]" />
            </div>

            <div className="relative z-10 max-w-6xl mx-auto space-y-10">
                <Link
                    href="/events"
                    className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-neutral-300 hover:text-[#2DD4BF] transition-colors"
                >
                    <ArrowLeft className="w-4 h-4" />
                    Back to All Events
                </Link>

                {/* Header & Banner */}
                <section className="rounded-[2.5rem] border border-white/10 bg-[#111]/85 overflow-hidden shadow-2xl">
                    {heroImage && (
                        <div className="relative w-full aspect-[21/9] min-h-[220px] shimmer-surface border-b border-white/10">
                            <Image
                                src={heroImage}
                                alt={event.title}
                                fill
                                priority
                                sizes="(max-width: 1200px) 100vw, 1200px"
                                className="object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#111] via-[#111]/30 to-transparent" />
                        </div>
                    )}

                    <div className="p-8 md:p-12 space-y-6">
                        <div className="flex flex-wrap items-center gap-3">
                            <span className="px-3.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-bold uppercase tracking-widest text-neutral-200">
                                {event.category}
                            </span>
                            <span
                                className={`inline-flex items-center gap-2 px-4 py-1 rounded-full text-[11px] font-black uppercase tracking-[0.2em] border ${
                                    event.availability.canRegister
                                        ? 'border-[#2DD4BF]/40 bg-[#2DD4BF]/15 text-[#2DD4BF]'
                                        : 'border-white/15 bg-white/5 text-neutral-300'
                                }`}
                            >
                                {event.availability.canRegister && (
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#2DD4BF] animate-pulse" />
                                )}
                                {event.availability.label}
                            </span>
                        </div>

                        <h1 className="text-4xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white font-headline leading-none">
                            {event.title}
                        </h1>
                        <p className="text-lg text-neutral-300 leading-relaxed max-w-3xl">
                            {event.shortDescription}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-white/10">
                            <div className="flex items-start gap-3">
                                <Calendar className="w-4 h-4 text-[#2DD4BF] mt-0.5 shrink-0" />
                                <div className="text-xs space-y-0.5">
                                    <span className="text-neutral-400 uppercase tracking-wider font-bold block">Schedule</span>
                                    <span className="text-neutral-200 font-medium block">{formatDateTime(event.startDate)}</span>
                                    <span className="text-neutral-400 block">to {formatDateTime(event.endDate)}</span>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <MapPin className="w-4 h-4 text-[#2DD4BF] mt-0.5 shrink-0" />
                                <div className="text-xs space-y-0.5">
                                    <span className="text-neutral-400 uppercase tracking-wider font-bold block">Venue</span>
                                    <span className="text-neutral-200 font-medium block">{event.venue}</span>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Clock className="w-4 h-4 text-[#2DD4BF] mt-0.5 shrink-0" />
                                <div className="text-xs space-y-0.5">
                                    <span className="text-neutral-400 uppercase tracking-wider font-bold block">Deadline</span>
                                    <span className="text-neutral-200 font-medium block">
                                        {event.registrationClosesAt ? formatDateTime(event.registrationClosesAt) : 'Until event starts'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <Users className="w-4 h-4 text-[#2DD4BF] mt-0.5 shrink-0" />
                                <div className="text-xs space-y-0.5">
                                    <span className="text-neutral-400 uppercase tracking-wider font-bold block">Capacity</span>
                                    <span className="text-neutral-200 font-medium block">
                                        {event.maxCapacity
                                            ? `${event.confirmedCount} / ${event.maxCapacity} Registered`
                                            : `${event.confirmedCount} Registered (Open)`}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Main 2-column content: Details + Registration Form */}
                <div className="grid grid-cols-1 lg:grid-cols-[1.1fr_1fr] gap-8 items-start">
                    {/* Left Column: Poster, Full Description, Guidelines & Contacts */}
                    <div className="space-y-8">
                        {event.posterUrl && event.posterUrl !== event.bannerUrl && (
                            <div className="rounded-3xl border border-white/10 bg-[#111] p-4">
                                <div className="relative w-full aspect-[4/5] rounded-2xl overflow-hidden shimmer-surface">
                                    <Image
                                        src={event.posterUrl}
                                        alt={`${event.title} poster`}
                                        fill
                                        sizes="(max-width: 1024px) 100vw, 50vw"
                                        className="object-contain"
                                    />
                                </div>
                            </div>
                        )}

                        <section className="rounded-3xl border border-white/10 bg-[#111]/85 p-8 space-y-4">
                            <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#2DD4BF]">
                                About This Event
                            </span>
                            <div className="text-neutral-200 leading-relaxed whitespace-pre-line text-sm sm:text-base">
                                {event.fullDescription}
                            </div>
                        </section>

                        {event.guidelines && (
                            <section className="rounded-3xl border border-white/10 bg-[#111]/85 p-8 space-y-4">
                                <span className="inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-[0.25em] text-[#2DD4BF]">
                                    <ShieldCheck className="w-4 h-4" />
                                    Guidelines &amp; Rules
                                </span>
                                <div className="text-neutral-300 leading-relaxed whitespace-pre-line text-sm sm:text-base">
                                    {event.guidelines}
                                </div>
                            </section>
                        )}

                        {(event.contactName || event.contactEmail || event.contactPhone) && (
                            <section className="rounded-3xl border border-white/10 bg-[#111]/85 p-8 space-y-4">
                                <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#2DD4BF]">
                                    Event Point of Contact
                                </span>
                                <div className="space-y-2 text-sm text-neutral-300">
                                    {event.contactName && <p className="font-bold text-white">{event.contactName}</p>}
                                    {event.contactEmail && (
                                        <p className="flex items-center gap-2">
                                            <Mail className="w-4 h-4 text-[#2DD4BF]" />
                                            <a href={`mailto:${event.contactEmail}`} className="hover:text-[#2DD4BF] transition-colors">
                                                {event.contactEmail}
                                            </a>
                                        </p>
                                    )}
                                    {event.contactPhone && (
                                        <p className="flex items-center gap-2">
                                            <Phone className="w-4 h-4 text-[#2DD4BF]" />
                                            <span>{event.contactPhone}</span>
                                        </p>
                                    )}
                                </div>
                            </section>
                        )}
                    </div>

                    {/* Right Column: Dynamic Registration Form */}
                    <section id="register" className="rounded-3xl border border-white/10 bg-[#111]/90 p-8 md:p-10 space-y-6 lg:sticky lg:top-28">
                        <div className="space-y-2 border-b border-white/10 pb-5">
                            <span className="text-[11px] font-black uppercase tracking-[0.25em] text-[#2DD4BF]">
                                Official Registration
                            </span>
                            <h2 className="text-2xl sm:text-3xl font-black text-white font-headline uppercase tracking-tight">
                                {event.availability.label}
                            </h2>
                        </div>

                        {event.availability.canRegister ? (
                            event.fields.length > 0 ? (
                                <DynamicRegistrationForm
                                    slug={event.slug}
                                    eventTitle={event.title}
                                    fields={event.fields}
                                />
                            ) : (
                                <p className="text-sm text-neutral-300">
                                    Registration form fields have not been configured for this event yet.
                                </p>
                            )
                        ) : (
                            <div className="p-6 rounded-2xl border border-white/10 bg-white/[0.03] space-y-2 text-sm text-neutral-300">
                                <p className="font-bold text-white">{event.availability.label}</p>
                                <p className="text-neutral-400">
                                    {event.availability.state === 'OPENS_SOON' && event.registrationOpensAt
                                        ? `Registrations will open on ${formatDateTime(event.registrationOpensAt)}.`
                                        : 'Registrations are currently closed for this event.'}
                                </p>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </main>
    );
}
