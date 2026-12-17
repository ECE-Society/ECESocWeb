'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { ArrowRight } from 'lucide-react';
import { flagshipEvent } from '../lib/data';
import { TechathonModal } from './techathon-modal';
import { useState } from 'react';
import { SectionReveal } from '@/modules/home/components/section-reveal';
import { TextDecode } from '@/modules/home/components/text-decode';
import { MagneticWrap } from '@/modules/home/components/magnetic-button';

export function FlagshipCard() {
    const [modalOpen, setModalOpen] = useState(false);
    const event = flagshipEvent;
    const Icon = event.icon;
    const BadgeIcon = event.badgeIcon;

    return (
        <>
            <TechathonModal open={modalOpen} onClose={() => setModalOpen(false)} />

            <SectionReveal className="mb-12 text-center flex flex-col items-center gap-6">
                <span className="text-[#2DD4BF] font-black tracking-[0.3em] uppercase text-xs">
                    <TextDecode text="Featured" />
                </span>
                <h2 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight">
                    Our Flagship <br />
                    <span className="text-[#2DD4BF]">Event</span>
                </h2>
                <p className="text-neutral-300 text-lg md:text-xl leading-relaxed font-medium max-w-2xl">
                    The signature festival that defines our year — bringing together the brightest ECE minds for a month-long innovation sprint.
                </p>
            </SectionReveal>

            {/* Full-width flagship card — Tip 11 (next/image with reserved space), Tip 16 (descriptive CTA), Tip 18 (keyboard accessible) */}
            <motion.div
                role="button"
                tabIndex={0}
                aria-label={`View ${event.title} flagship event details`}
                onClick={() => setModalOpen(true)}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setModalOpen(true);
                    }
                }}
                whileHover={{ y: -6, scale: 1.01 }}
                transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
                className="group relative w-full bg-[#111]/80 backdrop-blur-md rounded-[3rem] overflow-hidden cursor-pointer transition-all duration-200 shadow-[0_20px_50px_-20px_rgba(0,0,0,0.8)] hover:border-[#2DD4BF]/40 hover:shadow-[0_0_60px_-10px_rgba(45,212,191,0.25)] text-left"
                style={{
                    border: `1px solid rgba(255,255,255,0.08)`,
                }}
            >
                {/* Glow layers */}
                <div className="absolute -inset-1 bg-gradient-to-br from-[#2DD4BF]/20 via-transparent to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 blur-2xl pointer-events-none" />
                <div className="absolute inset-0 bg-gradient-to-br from-[#2DD4BF]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity rounded-[3rem] pointer-events-none" />

                {/* Top shimmer line */}
                <div className="absolute top-0 left-10 right-10 h-[1px] opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none bg-gradient-to-r from-transparent via-[#2DD4BF]/60 to-transparent" />

                {/* Flagship badge */}
                <div className="absolute top-6 right-6 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full backdrop-blur-sm border border-[#2DD4BF]/25 bg-[#2DD4BF]/10">
                    <BadgeIcon className="w-3 h-3 text-[#2DD4BF]" style={{ fill: '#2DD4BF' }} />
                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-[#2DD4BF]">
                        {event.badgeLabel}
                    </span>
                </div>

                {/* Content — image first on mobile, side-by-side on lg */}
                <div className="relative z-10 flex flex-col lg:grid lg:grid-cols-[1fr_1.8fr] gap-0">
                    {event.image && (
                        <div className="relative overflow-hidden bg-neutral-950/80 lg:rounded-tr-[2.5rem] p-2 min-h-[240px] lg:min-h-[420px] order-first lg:order-last">
                            <div className="relative w-full h-full min-h-[224px] lg:min-h-[404px] rounded-xl overflow-hidden shimmer-surface">
                                <Image
                                    src={event.image}
                                    alt={event.title}
                                    fill
                                    priority
                                    sizes="(max-width: 1024px) 100vw, 60vw"
                                    className="object-cover object-center group-hover:scale-[1.03] transition-transform duration-500"
                                />
                            </div>
                            {/* Fade overlay on left edge for desktop */}
                            <div className="absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#111] to-transparent pointer-events-none hidden lg:block" />
                        </div>
                    )}

                    {/* Text */}
                    <div className="flex flex-col justify-between gap-6 p-8 md:p-10 lg:p-14 order-last lg:order-first">
                        <div className="flex flex-col gap-6">
                            {/* Icon + label */}
                            <div className="flex items-center gap-3">
                                <div className="flex items-center justify-center w-14 h-14 rounded-2xl border border-[#2DD4BF]/25 bg-[#2DD4BF]/10 transition-all duration-200 group-hover:border-[#2DD4BF]/50 group-hover:scale-105 group-hover:rotate-3">
                                    <Icon className="w-6 h-6 text-[#2DD4BF]" />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-[0.3em] text-[#2DD4BF]">
                                    {event.tagline}
                                </span>
                            </div>

                            <h2 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight group-hover:text-[#2DD4BF] transition-colors duration-200 uppercase tracking-tight">
                                {event.title}
                            </h2>

                            <p className="text-neutral-300 font-medium leading-relaxed text-base md:text-lg group-hover:text-neutral-100 transition-colors duration-200 max-w-lg">
                                {event.description}
                            </p>

                            {/* Metadata chips */}
                            <div className="flex flex-wrap gap-3">
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-300 bg-white/5 border border-white/10 rounded-full px-3 py-1">
                                    📅 {event.date}
                                </span>
                                <span className="flex items-center gap-1.5 text-xs font-semibold text-neutral-300 bg-white/5 border border-white/10 rounded-full px-3 py-1">
                                    📍 {event.location}
                                </span>
                            </div>
                        </div>

                        {/* Magnetic CTA (#3) */}
                        <MagneticWrap className="w-full sm:w-auto">
                            {(labelStyle) => (
                                <button
                                    type="button"
                                    onClick={(e) => { e.stopPropagation(); setModalOpen(true); }}
                                    className="group/btn flex items-center gap-3 px-8 py-4 rounded-full text-xs font-black uppercase tracking-[0.3em] transition-all duration-200 cursor-pointer bg-[#111] border border-white/15 text-white hover:border-[#2DD4BF]/60 hover:bg-[#2DD4BF]/10 hover:text-[#2DD4BF] hover:shadow-[0_0_30px_-10px_rgba(45,212,191,0.4)] w-full sm:w-auto justify-center sm:justify-start active:scale-x-[1.02] active:scale-y-[0.97]"
                                >
                                    <motion.span style={labelStyle} className="inline-flex items-center gap-3">
                                        <span>View Event Details</span>
                                        <ArrowRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover/btn:translate-x-1" />
                                    </motion.span>
                                </button>
                            )}
                        </MagneticWrap>
                    </div>
                </div>
            </motion.div>
        </>
    );
}
