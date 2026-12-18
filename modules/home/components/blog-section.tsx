'use client';

import { motion } from 'framer-motion';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
import { SectionReveal } from './section-reveal';
import { TextDecode } from './text-decode';
import { MagneticWrap } from './magnetic-button';
import { useState } from 'react';
import Link from 'next/link';
import { BlogPost } from '@/modules/blogs/types';

export const BlogSection = ({ posts = [] }: { posts?: BlogPost[] }) => {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    if (!posts || posts.length === 0) return null;

    // Desktop fan stacks left -> right (highest index on top at the right),
    // so reversing puts the newest blog on the rightmost top card and reads newest -> oldest right-to-left.
    const fanPosts = [...posts].reverse();

    // Rotation and position logic for the fanned-out effect
    const getCardStyles = (index: number) => {
        const mid = Math.floor(fanPosts.length / 2);
        const offset = index - mid;

        const rotationAngle = offset * 6;
        const xOffset = offset * 130;
        const yOffset = Math.abs(offset) * 25;

        return {
            rotate: rotationAngle,
            x: xOffset,
            y: yOffset,
            index: index
        };
    };

    return (
        <section className="relative py-10 lg:py-16 px-6 bg-[#000] overflow-hidden section-glow-bottom">
            <div className="max-w-[1800px] mx-auto text-center">
                {/* Header */}
                <SectionReveal className="text-center mb-10">
                    <div className="flex flex-col gap-6 items-center">
                        <span className="text-[#2DD4BF] font-black tracking-[0.3em] uppercase text-xs">
                            <TextDecode text="Insights" />
                        </span>
                        <h2 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight">
                            Explore Our <br />
                            <span className="text-[#2DD4BF]">Technical Blogs</span>
                        </h2>
                    </div>
                    <p className="text-neutral-300 text-lg md:text-xl max-w-2xl mt-8 font-medium leading-relaxed mx-auto">
                        Cutting-edge insights covering Electronics, Artificial Intelligence, and the future of Silicon.
                    </p>
                </SectionReveal>

                {/* Fan Layout Container (Desktop) — Tip 6 (Stage Focus) & Tip 9 (<400ms hover) */}
                <div className="relative h-[550px] hidden [@media(min-aspect-ratio:1300/930)]:flex justify-center items-center mb-2 perspective-[1500px]">
                    {fanPosts.map((post, index) => {
                        const style = getCardStyles(index);
                        const isDimmed = hoveredIndex !== null && hoveredIndex !== index;
                        // Fan-out parting (#5): neighboring cards part smoothly around the hovered card
                        const partOffsetX =
                            hoveredIndex === null || hoveredIndex === index
                                ? 0
                                : index < hoveredIndex
                                  ? -34
                                  : 34;

                        return (
                            <motion.div
                                key={post.id}
                                initial={{
                                    opacity: 0.25,
                                    rotate: 0,
                                    x: 0,
                                    y: 0,
                                    scale: 0.95
                                }}
                                whileInView={{
                                    opacity: isDimmed ? 0.55 : 1,
                                    rotate: style.rotate,
                                    x: style.x + partOffsetX,
                                    y: style.y,
                                    scale: 1,
                                    transition: {
                                        duration: 0.5,
                                        ease: [0.4, 0, 0.2, 1],
                                        delay: index * 0.05
                                    }
                                }}
                                animate={{
                                    opacity: isDimmed ? 0.55 : 1,
                                    x: style.x + partOffsetX,
                                }}
                                transition={{
                                    duration: 0.22,
                                    ease: "easeOut"
                                }}
                                viewport={{ once: true, margin: "-80px" }}
                                whileHover={{
                                    rotate: 0,
                                    y: -30,
                                    scale: 1.15,
                                    opacity: 1,
                                    zIndex: 50,
                                    transition: { duration: 0.28, ease: [0.16, 1, 0.3, 1] }
                                }}
                                onMouseEnter={() => setHoveredIndex(index)}
                                onMouseLeave={() => setHoveredIndex(null)}
                                className="absolute w-[300px] md:w-[350px] h-[350px] md:h-[400px] rounded-[3rem] overflow-hidden border border-white/10 cursor-pointer shadow-[0_30px_60px_-15px_rgba(0,0,0,0.8)] group"
                                style={{ zIndex: style.index }}
                            >
                                <Link href={`/blogs/${post.id}`} className="block w-full h-full relative rounded-[3rem]">
                                    <div className="absolute inset-0 z-0 shimmer-surface">
                                        {post.image && (
                                            <Image
                                                src={post.image}
                                                alt={post.title}
                                                fill
                                                loading="eager"
                                                className="object-cover transition-[filter] duration-700 grayscale-[0.3] group-hover:grayscale-0"
                                                sizes="(max-width: 768px) 300px, 350px"
                                            />
                                        )}
                                    </div>

                                    {/* Overlay & Content — Tip 19: High contrast text over image */}
                                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10" />

                                    <div className="absolute bottom-0 left-0 right-0 p-10 transform translate-y-8 group-hover:translate-y-0 opacity-0 group-hover:opacity-100 transition-all duration-250 delay-[40ms] z-20 text-left">
                                        <div className="flex items-center gap-3 mb-4">
                                            <div className="h-[2px] w-8 bg-[#2DD4BF]" />
                                            <span className="text-[#2DD4BF] font-black text-xs uppercase tracking-[0.3em]">{post.tags?.[0] || "Editorial"}</span>
                                        </div>
                                        <h3 className="text-white font-black text-2xl leading-tight mb-8 tracking-tight italic">
                                            {post.title}
                                        </h3>
                                        <div className="flex items-center justify-between border-t border-white/15 pt-6 mt-auto">
                                            <span className="text-neutral-300 font-mono text-xs font-bold uppercase tracking-widest">{post.date}</span>
                                            <div className="w-10 h-10 rounded-full bg-[#2DD4BF] flex items-center justify-center text-black">
                                                <ArrowUpRight className="w-5 h-5 shadow-sm" />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Inner Border on Hover */}
                                    <div className="absolute inset-4 border border-[#2DD4BF]/0 group-hover:border-[#2DD4BF]/25 rounded-[1.8rem] transition-all duration-300 pointer-events-none z-30" />
                                </Link>
                            </motion.div>
                        );
                    })}
                </div>

                {/* Mobile List Layout Container — Tip 6 (.focus-grid) & Tip 11 (image space reserved) */}
                <div className="focus-grid flex flex-col [@media(min-aspect-ratio:1300/930)]:hidden gap-4 mt-8 mb-12 text-left max-w-2xl mx-auto px-4">
                    {posts.map((post, index) => (
                        <motion.div
                            key={post.id}
                            initial={{ opacity: 0.2, y: 16 }}
                            whileInView={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: Math.min(index * 0.05, 0.35), ease: [0.16, 1, 0.3, 1] }}
                            viewport={{ once: true, margin: "-40px" }}
                            className="group relative bg-[#111]/80 backdrop-blur-md border border-white/10 rounded-2xl overflow-hidden transition-all duration-200 hover:border-[#2DD4BF]/50 flex flex-row items-stretch cursor-pointer"
                        >
                            <Link href={`/blogs/${post.id}`} className="flex flex-row w-full items-stretch rounded-2xl">
                                <div className="relative aspect-square w-[90px] sm:w-[110px] shrink-0 m-3 rounded-xl overflow-hidden shimmer-surface">
                                    {post.image && (
                                        <Image
                                            src={post.image}
                                            alt={post.title}
                                            fill
                                            loading={index === 0 ? 'eager' : undefined}
                                            className="object-cover transition-[filter] duration-300 grayscale-[0.25] group-hover:grayscale-0"
                                            sizes="(max-width: 768px) 110px, 110px"
                                        />
                                    )}
                                </div>

                                <div className="p-3 sm:p-4 pl-1 sm:pl-2 flex flex-col justify-center flex-grow">
                                    <div className="flex items-center gap-2 mb-1 sm:mb-2">
                                        <div className="h-[2px] w-4 bg-[#2DD4BF]" />
                                        <span className="text-[#2DD4BF] font-black text-[10px] uppercase tracking-[0.2em]">{post.tags?.[0] || "Editorial"}</span>
                                    </div>
                                    <h3 className="text-white font-bold text-sm sm:text-base leading-snug line-clamp-2">
                                        {post.title}
                                    </h3>
                                    <div className="mt-auto pt-2">
                                        <span className="text-neutral-300 font-mono text-[10px] font-bold uppercase tracking-widest">{post.date}</span>
                                    </div>
                                </div>
                            </Link>
                        </motion.div>
                    ))}
                </div>

                {/* View More Blogs — Magnetic CTA (#3) */}
                <SectionReveal delay={0.15} className="relative z-10">
                    <MagneticWrap>
                        {(labelStyle) => (
                            <Link
                                href="/blogs"
                                className="group relative inline-flex items-center justify-center px-14 py-6 overflow-hidden rounded-full bg-[#111] border border-white/15 text-white font-black uppercase text-xs tracking-[0.4em] transition-all duration-200 hover:border-[#2DD4BF]/50 hover:shadow-[0_0_40px_-10px_rgba(45,212,191,0.5)] active:scale-x-[1.02] active:scale-y-[0.97] cursor-pointer"
                            >
                                <motion.span style={labelStyle} className="relative z-10 group-hover:text-[#2DD4BF] transition-colors duration-200 inline-block">
                                    View More Blogs
                                </motion.span>
                                <div className="absolute inset-0 bg-gradient-to-r from-[#2DD4BF]/10 to-purple-500/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none" />
                            </Link>
                        )}
                    </MagneticWrap>
                </SectionReveal>
            </div>
        </section>
    );
};
