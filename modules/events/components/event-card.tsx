'use client';

import { motion, AnimatePresence } from 'framer-motion';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { type EventItem } from '../lib/data';
import { SectionReveal } from '@/modules/home/components/section-reveal';

export function EventCard({
    event,
    delay,
    onCardClick,
}: {
    event: EventItem;
    delay: number;
    onCardClick: () => void;
}) {
    const Icon = event.icon;
    const [hovered, setHovered] = useState(false);

    return (
        <SectionReveal delay={Math.min(delay, 0.4)} className="w-full">
            <motion.div
                role="button"
                tabIndex={0}
                aria-label={`View ${event.title} event details`}
                onClick={onCardClick}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onCardClick();
                    }
                }}
                className="group relative overflow-hidden cursor-pointer rounded-[3rem] border border-white/10 bg-[#111]/80 backdrop-blur-md transition-all duration-200 w-full min-h-[580px] flex flex-col shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] hover:border-[#2DD4BF]/40 hover:shadow-[0_0_60px_-10px_rgba(45,212,191,0.25)] hover:z-20 text-left"
                whileHover={{ y: -8, scale: 1.02 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onMouseEnter={(e) => {
                    setHovered(true);
                    (e.currentTarget as HTMLElement).style.boxShadow = '0 0 60px -10px rgba(45,212,191,0.25)';
                }}
                onMouseLeave={(e) => {
                    setHovered(false);
                    (e.currentTarget as HTMLElement).style.boxShadow = '0 20px 50px -20px rgba(0,0,0,0.8)';
                }}
            >
                {/* Glow layers */}
                <div className="absolute -inset-1 bg-gradient-to-br from-[#2DD4BF]/20 via-transparent to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-2xl pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-br from-[#2DD4BF]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-[3rem] pointer-events-none" />

                {/* Top shimmer */}
                <div className="absolute top-0 left-10 right-10 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-gradient-to-r from-transparent via-[#2DD4BF]/60 to-transparent" />

                {/* Category badge */}
                {event.category === 'workshop' && (
                    <div className="absolute top-5 right-5 z-10 px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 text-[#2DD4BF]">
                        Workshop
                    </div>
                )}

                {/* Card content */}
                <div className="relative z-10 p-8 md:p-10 flex flex-col gap-5 flex-1 h-full">
                    {/* Icon */}
                    <div className="flex items-center justify-center w-14 h-14 rounded-2xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 transition-all duration-200 group-hover:border-[#2DD4BF]/50 group-hover:scale-110 group-hover:rotate-3 flex-shrink-0">
                        <Icon className="w-6 h-6 text-[#2DD4BF]" />
                    </div>

                    {/* Title — Tip 19: contrast-checked tagline */}
                    <div className="flex flex-col gap-1 min-h-[4.75rem] justify-start">
                        <h3 className="text-3xl md:text-4xl font-black uppercase tracking-tight leading-none text-white transition-colors duration-200 group-hover:text-[#2DD4BF]">
                            {event.title}
                        </h3>
                        <span className="text-xs font-semibold uppercase tracking-widest text-neutral-400">{event.tagline}</span>
                    </div>

                    {/* Cover image — Tip 11: reserved h-72 space with next/image */}
                    {event.image && (
                        <div className="rounded-xl shimmer-surface p-2 overflow-hidden flex items-center justify-center h-72 w-full flex-shrink-0">
                            <div className="relative w-full h-full">
                                <Image
                                    src={event.image}
                                    alt={event.title}
                                    fill
                                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                    className="object-contain object-center rounded-lg transition-transform duration-300 group-hover:scale-105"
                                />
                            </div>
                        </div>
                    )}

                    {/* Hover-reveal description — crisp enter, shorter exit */}
                    <AnimatePresence>
                        {hovered && (
                            <motion.div
                                key="desc"
                                initial={{ opacity: 0, height: 0, y: 6 }}
                                animate={{ opacity: 1, height: 'auto', y: 0, transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] } }}
                                exit={{ opacity: 0, height: 0, y: 4, transition: { duration: 0.12, ease: 'easeIn' } }}
                                className="overflow-hidden"
                            >
                                <p className="text-neutral-200 font-medium leading-relaxed text-sm pt-1 pb-2">
                                    {event.description}
                                </p>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Footer — Tip 16 (View Details) & Tip 19 (Contrast) */}
                    <div className="flex items-center justify-between pt-4 border-t border-white/10 transition-colors duration-200 mt-auto">
                        <div className="flex gap-2 flex-wrap">
                            {event.tags.slice(0, 2).map((tag) => (
                                <span
                                    key={tag}
                                    className="px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider bg-white/5 text-neutral-300 group-hover:bg-white/10 group-hover:text-white transition-all duration-200"
                                >
                                    {tag}
                                </span>
                            ))}
                        </div>
                        <div
                            className="flex items-center gap-1.5 text-xs font-black uppercase tracking-[0.15em] transition-opacity duration-200 opacity-85 group-hover:opacity-100"
                            style={{ color: event.color }}
                        >
                            <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-200">View Details</span>
                            <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                        </div>
                    </div>
                </div>
            </motion.div>
        </SectionReveal>
    );
}
