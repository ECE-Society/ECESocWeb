'use client';

import { motion } from 'framer-motion';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight, Clock } from 'lucide-react';
import { BlogPost } from '../types';
import { TextDecode } from '@/modules/home/components/text-decode';
import { MagneticWrap } from '@/modules/home/components/magnetic-button';

export const BlogHero = ({ post }: { post: BlogPost }) => {
    const wordCount = post.content === "Content pending" ? 500 : post.content.split(/\s+/).length;
    const readingTime = Math.ceil(wordCount / 200);

    return (
        <section className="relative w-full h-[70vh] md:h-[80vh] min-h-[600px] mb-20 md:mb-32 rounded-[3.5rem] overflow-hidden group">
            {/* Immersive Background Image — #5 Skeleton shimmer handoff */}
            <div className="absolute inset-0 shimmer-surface">
                {post.image && (
                    <Image
                        src={post.image}
                        alt={post.title}
                        fill
                        className="object-cover object-[center_40%] transition-transform duration-700 group-hover:scale-105"
                        priority
                    />
                )}
                {/* Layered Overlays for Depth */}
                <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/65 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-r from-surface/85 via-surface/35 to-transparent" />
                <div className="absolute inset-0 bg-black/20" />
            </div>

            {/* Content Container — Tip 11 (text visible immediately) & Tip 9 (<350ms settle) */}
            <div className="relative z-10 h-full flex flex-col justify-end p-10 md:p-16 lg:p-24 max-w-[1400px]">
                <motion.div
                    initial={{ opacity: 0.75, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
                    className="flex flex-col gap-8 max-w-4xl"
                >
                    {/* Featured Badge */}
                    <div className="glass-panel w-fit px-5 py-2 rounded-full border border-tertiary/20 flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-tertiary animate-pulse" />
                        <span className="text-tertiary font-black tracking-[0.2em] uppercase text-[10px]">
                            <TextDecode text="Featured Entry" immediate />
                        </span>
                    </div>

                    {/* Meta Info (Date) */}
                    <div className="flex items-center gap-4 text-neutral-200 font-black text-xs uppercase tracking-widest bg-black/50 backdrop-blur-md w-fit px-4 py-2 rounded-lg border border-white/10">
                        <span>{post.date}</span>
                    </div>

                    {/* Title */}
                    <h1 className="text-5xl md:text-7xl lg:text-8xl font-black text-white leading-[0.9] tracking-tighter uppercase">
                        {post.title.split(':').map((part, i) => (
                            <span key={i} className="block last:text-tertiary">
                                {part}{i === 0 && post.title.includes(':') ? ':' : ''}
                            </span>
                        ))}
                    </h1>

                    {/* Excerpt */}
                    <p className="text-neutral-200 text-lg md:text-xl font-medium leading-relaxed max-w-2xl line-clamp-3">
                        {post.excerpt}
                    </p>

                    {/* Action Area — Magnetic CTA (#3) & Contrast */}
                    <div className="flex flex-wrap items-center gap-8 mt-4">
                        <MagneticWrap>
                            {(labelStyle) => (
                                <Link
                                    href={`/blogs/${post.id}`}
                                    className="px-10 py-5 bg-white text-black font-black uppercase tracking-widest rounded-full hover:bg-tertiary hover:shadow-[0_0_30px_rgba(45,212,191,0.5)] transition-all duration-200 active:scale-x-[1.02] active:scale-y-[0.97] inline-flex items-center gap-4 text-xs cursor-pointer"
                                >
                                    <motion.span style={labelStyle} className="inline-flex items-center gap-4">
                                        <span>Read Investigation</span>
                                        <ArrowUpRight className="w-5 h-5" />
                                    </motion.span>
                                </Link>
                            )}
                        </MagneticWrap>

                        <div className="flex items-center gap-3 text-neutral-300 font-black text-[10px] uppercase tracking-[0.2em]">
                            <Clock className="w-4 h-4 text-tertiary" />
                            <span>Est. {readingTime} min read</span>
                        </div>
                    </div>
                </motion.div>
            </div>

            {/* Inner Interactive Border */}
            <div className="absolute inset-6 border border-white/5 rounded-[2.8rem] pointer-events-none transition-all duration-300 group-hover:border-tertiary/20" />
        </section>
    );
};
