'use client';

import { motion, PanInfo, useMotionValue, useSpring, useTransform, useVelocity } from 'framer-motion';
import Image from 'next/image';
import { useEffect, useState, useRef } from 'react';
import { SectionReveal } from './section-reveal';
import { TextDecode } from './text-decode';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export const GallerySection = ({ images }: { images: string[] }) => {
    const activeGalleryImages = images && images.length > 0 ? images : ['/blogs/06_03_2026.jpg'];
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    // #9 Velocity tilt: subtle tilt proportional to horizontal drag speed
    const dragX = useMotionValue(0);
    const dragVelocity = useVelocity(dragX);
    const rawTilt = useTransform(dragVelocity, [-1200, 0, 1200], [-3.5, 0, 3.5]);
    const dragTilt = useSpring(rawTilt, { stiffness: 280, damping: 26 });

    const nextSlide = () => {
        setActiveIndex((prev) => (prev + 1) % activeGalleryImages.length);
    };

    const prevSlide = () => {
        setActiveIndex((prev) => (prev - 1 + activeGalleryImages.length) % activeGalleryImages.length);
    };

    useEffect(() => {
        if (!isPaused) {
            intervalRef.current = setInterval(() => {
                setActiveIndex((prev) => (prev + 1) % activeGalleryImages.length);
            }, 2600);
        } else if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }
        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current);
        };
    }, [isPaused, activeGalleryImages.length]);

    // Tip 4: Rubber-band drag past bounds with spring return or slide change
    const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        if (info.offset.x < -45 || info.velocity.x < -300) {
            nextSlide();
        } else if (info.offset.x > 45 || info.velocity.x > 300) {
            prevSlide();
        }
    };

    return (
        <section className="relative pt-10 lg:pt-16 pb-0 px-6 bg-gradient-to-b from-[#0e0e0e] to-[#080808] overflow-hidden">
            <div className="w-full">
                <SectionReveal className="mb-0 flex flex-col items-center text-center px-6 max-w-[1800px] mx-auto">
                    <div className="flex flex-col gap-6 items-center">
                        <span className="text-[#2DD4BF] font-black tracking-[0.3em] uppercase text-xs">
                            <TextDecode text="Visual Synthesis" />
                        </span>
                        <h2 className="text-5xl md:text-6xl font-black text-white leading-tight">
                            The Ingenuity <br />
                            <span className="text-[#2DD4BF]">Gallery</span>
                        </h2>
                    </div>
                </SectionReveal>

                {/* 3D Coverflow Container — Tip 4 (elastic rubber-band drag), Tip 8 (large Fitts arrow buttons) */}
                <div
                    className="relative h-[500px] flex items-center justify-center perspective-[1500px] touch-pan-y"
                    onMouseEnter={() => setIsPaused(true)}
                    onMouseLeave={() => setIsPaused(false)}
                >
                    {/* Left Arrow — anticipation wind-up before slide */}
                    <motion.button
                        type="button"
                        onClick={prevSlide}
                        aria-label="Previous gallery photo"
                        whileHover={{ scale: 1.08, backgroundColor: "rgba(45,212,191,0.2)" }}
                        whileTap={{ scale: 0.93, x: -3 }}
                        transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                        className="min-w-[48px] min-h-[48px] flex items-center justify-center absolute left-4 md:left-8 top-1/2 -translate-y-1/2 z-50 p-3 rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.5)] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] cursor-pointer"
                    >
                        <ChevronLeft className="w-6 h-6 sm:w-8 sm:h-8" />
                    </motion.button>

                    {/* Right Arrow — anticipation wind-up before slide */}
                    <motion.button
                        type="button"
                        onClick={nextSlide}
                        aria-label="Next gallery photo"
                        whileHover={{ scale: 1.08, backgroundColor: "rgba(45,212,191,0.2)" }}
                        whileTap={{ scale: 0.93, x: 3 }}
                        transition={{ duration: 0.15, ease: [0.4, 0, 0.2, 1] }}
                        className="min-w-[48px] min-h-[48px] flex items-center justify-center absolute right-4 md:right-8 top-1/2 -translate-y-1/2 z-50 p-3 rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.5)] transition-colors duration-200 hover:border-[#2DD4BF]/60 hover:text-[#2DD4BF] cursor-pointer"
                    >
                        <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8" />
                    </motion.button>

                    {/* Draggable 3D Stage — #4 Drag lift + #9 Carousel depth & Velocity tilt */}
                    <motion.div
                        drag="x"
                        style={{ x: dragX, rotate: dragTilt }}
                        dragConstraints={{ left: 0, right: 0 }}
                        dragElastic={0.25}
                        whileDrag={{ scale: 1.02 }}
                        onDragStart={() => setIsPaused(true)}
                        onDragEnd={handleDragEnd}
                        className="relative w-full h-full flex items-center justify-center preserve-3d cursor-grab active:cursor-grabbing"
                    >
                        {activeGalleryImages.map((src, index) => {
                            const offset = index - activeIndex;

                            let normalizedOffset = offset;
                            if (offset > activeGalleryImages.length / 2) normalizedOffset -= activeGalleryImages.length;
                            if (offset < -activeGalleryImages.length / 2) normalizedOffset += activeGalleryImages.length;

                            const absNormalizedOffset = Math.abs(normalizedOffset);
                            const isVisible = absNormalizedOffset <= 3;

                            return (
                                <motion.div
                                    key={index}
                                    initial={false}
                                    animate={{
                                        x: normalizedOffset * 320,
                                        y: absNormalizedOffset * 20, // Curved arc trajectory
                                        scale: 1 - absNormalizedOffset * 0.15,
                                        rotateY: normalizedOffset * -45,
                                        zIndex: 10 - absNormalizedOffset,
                                        filter: absNormalizedOffset === 0 ? 'blur(0px)' : `blur(${Math.min(absNormalizedOffset * 2, 5)}px)`,
                                        opacity: isVisible ? (absNormalizedOffset === 0 ? 1 : Math.max(0.25, 0.72 - absNormalizedOffset * 0.2)) : 0,
                                        pointerEvents: absNormalizedOffset <= 1 ? 'auto' : 'none'
                                    }}
                                    transition={{
                                        duration: 0.36,
                                        ease: [0.4, 0, 0.2, 1]
                                    }}
                                    onClick={() => setActiveIndex(index)}
                                    className="absolute w-[350px] md:w-[500px] aspect-[16/10] cursor-pointer group"
                                    style={{
                                        display: isVisible ? 'block' : 'none',
                                        transformStyle: 'preserve-3d'
                                    }}
                                >
                                    <div className="relative w-full h-full rounded-[3rem] overflow-hidden border border-white/10 shimmer-surface shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] transition-all duration-300 group-hover:border-[#2DD4BF]/40 group-hover:shadow-[0_0_40px_-5px_rgba(45,212,191,0.3)]">
                                        <Image
                                            src={src}
                                            alt={`Gallery image ${index + 1}`}
                                            fill
                                            draggable={false}
                                            className="object-cover transition-transform duration-700 group-hover:scale-105"
                                            sizes="500px"
                                        />

                                        {/* Dynamic Overlay */}
                                        <div className={`absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent transition-opacity duration-300 ${absNormalizedOffset === 0 ? 'opacity-100' : 'opacity-40 group-hover:opacity-100'}`} />

                                        {/* Status Text (focused on active card) */}
                                        <div className={`absolute bottom-10 left-10 transition-all duration-300 ${absNormalizedOffset === 0 ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 group-hover:opacity-100 group-hover:translate-y-0'}`}>
                                            <div className="flex flex-col gap-1">
                                                <span className="text-[#2DD4BF] font-black text-[10px] uppercase tracking-widest">Captured Moment #{index + 1}</span>
                                                <div className="h-[2px] w-6 bg-[#2DD4BF]" />
                                            </div>
                                        </div>
                                    </div>
                                </motion.div>
                            );
                        })}
                    </motion.div>
                </div>
            </div>

            <style jsx>{`
                .preserve-3d {
                    transform-style: preserve-3d;
                }
            `}</style>
        </section>
    );
};
