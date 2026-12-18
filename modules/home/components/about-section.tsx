'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';
import { SectionReveal } from './section-reveal';
import { NumberOdometer } from './number-odometer';
import { TextDecode } from './text-decode';

export const AboutSection = () => {
    return (
        <section id="about" className="relative py-10 lg:py-16 px-6 md:px-12 lg:px-16 max-w-[1800px] mx-auto section-glow-bottom">
            {/* Background Glow (Subtle) */}
            <div className="accent-glow top-1/2 left-0 -translate-y-1/2 -translate-x-1/2" />

            <SectionReveal className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                {/* Left Content */}
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col gap-6">
                        <span className="text-[#2DD4BF] font-black tracking-[0.3em] uppercase text-xs">
                            <TextDecode text="Our Identity" />
                        </span>
                        <h2 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight">
                            Synthesizing Talent & <br />
                            <span className="text-[#2DD4BF]">Technology</span>
                        </h2>
                    </div>

                    <div className="flex flex-col gap-8 text-neutral-300 text-lg md:text-xl leading-relaxed max-w-2xl font-medium">
                        <p>
                            Since its inception, ECESOC has served as the neural hub for engineering students.
                            We bridge the gap between theoretical schematics and real-world silicon applications.
                        </p>
                        <p>
                            From high-frequency communication labs to embedded system workshops,
                            we foster an environment where every &ldquo;bit&rdquo; of knowledge translates into tangible progress.
                        </p>
                    </div>

                    {/* Stats Grid — #2 Number Odometer + AA Contrast */}
                    <div className="grid grid-cols-2 gap-8 pt-6 border-t border-white/5">
                        <div className="flex flex-col gap-2">
                            <span className="flex items-center text-5xl font-black text-white tracking-tighter">
                                <NumberOdometer value={500} />
                                <span className="text-[#2DD4BF] text-3xl">+</span>
                            </span>
                            <span className="text-xs text-neutral-400 font-bold uppercase tracking-[0.2em]">Active Members</span>
                        </div>
                        <div className="flex flex-col gap-2">
                            <span className="flex items-center text-5xl font-black text-white tracking-tighter">
                                <NumberOdometer value={40} />
                                <span className="text-[#2DD4BF] text-3xl">+</span>
                            </span>
                            <span className="text-xs text-neutral-400 font-bold uppercase tracking-[0.2em]">Annual Events</span>
                        </div>
                    </div>
                </div>

                {/* Right Image Container — Tip 5 (masked wipe reveal) & Tip 11 (reserved aspect-[4/3] container space) */}
                <div className="relative flex justify-center lg:justify-end">
                    <motion.div
                        initial={{ clipPath: 'inset(0% 100% 0% 0% round 3rem)' }}
                        whileInView={{ clipPath: 'inset(0% 0% 0% 0% round 3rem)' }}
                        viewport={{ once: true, margin: '-60px' }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className="relative w-full max-w-4xl aspect-[4/3] p-2 bg-gradient-to-br from-[#2DD4BF]/20 to-transparent rounded-[3rem] overflow-hidden group transition-all duration-300 hover:shadow-[0_20px_80px_-20px_rgba(45,212,191,0.3)]"
                    >
                        <div className="relative w-full h-full rounded-[2.8rem] overflow-hidden border border-white/10 group-hover:border-[#2DD4BF]/50 shimmer-surface transition-colors duration-300">
                            <Image
                                src="/home/batch.PNG"
                                alt="ECESOC Team Representation"
                                fill
                                className="object-cover scale-[1.45] transition-transform duration-700 group-hover:scale-[1.52]"
                                sizes="(max-width: 1024px) 100vw, 50vw"
                            />
                            {/* Overlay Gradient */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-60" />
                        </div>

                        {/* Cyan Under-Glow on Hover */}
                        <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-4/5 h-10 bg-[#2DD4BF]/30 blur-3xl opacity-0 group-hover:opacity-100 transition-all duration-500 pointer-events-none" />
                    </motion.div>
                </div>
            </SectionReveal>
        </section>
    );
};
