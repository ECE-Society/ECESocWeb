'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import { Audiowide, Orbitron } from 'next/font/google';
import { MouseParticles } from './mouse-particles';
import { SectionReveal } from './section-reveal';
import { TextDecode } from './text-decode';
import { MagneticWrap } from './magnetic-button';

const audiowide = Audiowide({ subsets: ['latin'], weight: '400' });
const orbitron = Orbitron({ subsets: ['latin'], weight: '900' });

export const Hero = () => {
    return (
        <section className="relative flex flex-col items-center justify-center text-center px-4 min-h-screen overflow-hidden section-glow-bottom">
            {/* Background interactive particles */}
            <MouseParticles />

            {/* Tip 11 & Tip 9: Show real hero text first immediately, crisp masked settle (<350ms) */}
            <SectionReveal immediate className="relative z-10 flex flex-col items-center px-6 md:px-12 lg:px-16 max-w-[1800px] mx-auto w-full">
                <motion.span
                    initial={{ opacity: 0.7, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
                    className="text-[#2DD4BF] font-black tracking-[0.4em] uppercase text-xs mb-10 text-center"
                >
                    <TextDecode text="Welcome to Electronics & Communication" immediate />
                </motion.span>

                <motion.h1
                    initial={{ opacity: 0.85, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="text-7xl md:text-[9.5rem] mb-12 flex flex-wrap justify-center gap-x-8 leading-[0.85] uppercase"
                >
                    <div className={`relative group cursor-default ${orbitron.className}`}>
                        <span className="text-white relative z-10">ECE</span>
                        {/* Retro Glitch Layers */}
                        <span className="absolute inset-0 text-[#2DD4BF] opacity-40 -translate-x-1.5 translate-y-0.5 blur-[1px] pointer-events-none group-hover:animate-pulse">ECE</span>
                        <span className="absolute inset-0 text-red-500/30 opacity-30 translate-x-1.5 -translate-y-0.5 blur-[1px] pointer-events-none">ECE</span>
                    </div>
                    <span className={`text-[#2DD4BF] drop-shadow-[0_0_30px_rgba(45,212,191,0.3)] ${audiowide.className}`}>Society</span>
                </motion.h1>

                <motion.p
                    initial={{ opacity: 0.75, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                    className="max-w-2xl text-neutral-300 leading-relaxed text-lg md:text-xl font-medium mb-16 px-4"
                >
                    Empowering the next generation of engineers through neural-interfaced design, technical excellence, and hardware innovation. We bridge the gap between human logic and silicon execution.
                </motion.p>

                {/* Magnetic Hero CTAs (#3) with subtle tactile press squash-stretch and zero bounce */}
                <motion.div
                    initial={{ opacity: 0.85, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-wrap justify-center gap-6 sm:gap-8"
                >
                    <MagneticWrap>
                        {(labelStyle) => (
                            <Link
                                href="/events"
                                className="inline-flex items-center justify-center px-12 py-6 border-2 border-transparent bg-white text-black font-black uppercase tracking-widest rounded-full hover:bg-[#2DD4BF] hover:text-black hover:shadow-[0_0_30px_rgba(45,212,191,0.5)] cursor-pointer transition-all duration-200 active:scale-x-[1.02] active:scale-y-[0.96] text-xs"
                            >
                                <motion.span style={labelStyle} className="inline-block">
                                    Explore Our Events
                                </motion.span>
                            </Link>
                        )}
                    </MagneticWrap>
                    <MagneticWrap>
                        {(labelStyle) => (
                            <Link
                                href="/alumni"
                                className="inline-flex items-center justify-center px-12 py-6 border-2 border-white/15 text-white font-black uppercase tracking-widest rounded-full hover:border-[#2DD4BF] hover:bg-[#2DD4BF]/10 cursor-pointer transition-all duration-200 active:scale-x-[1.02] active:scale-y-[0.96] text-xs backdrop-blur-sm"
                            >
                                <motion.span style={labelStyle} className="inline-block">
                                    Meet Our Alumni
                                </motion.span>
                            </Link>
                        )}
                    </MagneticWrap>
                </motion.div>
            </SectionReveal>

            {/* Bottom Section Bleed */}
            <div className="absolute bottom-0 left-0 right-0 h-64 bg-gradient-to-t from-[#0e0e0e] to-transparent pointer-events-none z-20" />
        </section>
    );
};
