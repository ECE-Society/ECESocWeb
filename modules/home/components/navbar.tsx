'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';

const navItems = [
    { label: 'Home', href: '/' },
    { label: 'Blogs', href: '/blogs' },
    { label: 'Events', href: '/events' },
    { label: 'Alumni', href: '/alumni' },
    { label: 'Our Team', href: '/team' },
];

export function Navbar() {
    const [isOpen, setIsOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);
    const pathname = usePathname();

    const containerRef = useRef<HTMLDivElement | null>(null);
    const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
    const prevIndexRef = useRef<number>(-1);

    const activeIndex = navItems.findIndex(
        (item) => pathname === item.href || (pathname.startsWith(item.href) && item.href !== '/')
    );

    const [pillBounds, setPillBounds] = useState<{ left: number; right: number; movingRight: boolean } | null>(null);

    useEffect(() => {
        const handleScroll = () => {
            setScrolled(window.scrollY > 20);
        };
        window.addEventListener('scroll', handleScroll);
        handleScroll();
        return () => window.removeEventListener('scroll', handleScroll);
    }, []);

    useLayoutEffect(() => {
        const measure = () => {
            const container = containerRef.current;
            const activeEl = activeIndex >= 0 ? linkRefs.current[activeIndex] : null;
            if (!container || !activeEl) {
                setPillBounds(null);
                return;
            }
            const containerWidth = container.offsetWidth;
            const left = activeEl.offsetLeft;
            const right = containerWidth - (left + activeEl.offsetWidth);
            const movingRight = prevIndexRef.current !== -1 && activeIndex > prevIndexRef.current;
            prevIndexRef.current = activeIndex;
            setPillBounds({ left, right, movingRight });
        };

        measure();
        window.addEventListener('resize', measure);
        return () => window.removeEventListener('resize', measure);
    }, [activeIndex]);

    return (
        <nav className={`fixed top-0 left-0 w-full z-50 transition-all duration-200 ${
            scrolled ? 'bg-gradient-to-b from-black/95 to-black/40 backdrop-blur-md py-4 shadow-2xl' : 'bg-transparent py-6'
        }`}>
            <div className="max-w-[1400px] mx-auto px-6 md:px-12 lg:px-16">
                <div className="flex justify-between items-center">
                    {/* Logo */}
                    <Link
                        href="/"
                        onClick={(e) => {
                            if (pathname === '/') {
                                e.preventDefault();
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                        }}
                        className="flex-shrink-0 flex items-center gap-3 group rounded-full pr-2"
                    >
                        <Image
                            src="/home/logo.png"
                            alt="ECE SOC Logo"
                            width={36}
                            height={36}
                            priority
                            className="w-9 h-9 bg-white border-2 border-white/20 rounded-full transition-all duration-200 group-hover:scale-105 group-hover:border-[#2DD4BF]/50 group-hover:shadow-[0_0_20px_rgba(45,212,191,0.4)]"
                        />
                        <span className="text-xl font-black text-white tracking-widest transition-colors duration-200 group-hover:text-[#2DD4BF]">
                            ECESOC
                        </span>
                    </Link>

                    {/* Navigation Links — #4 Tab pill glide: front edge moves first, trailing edge catches up */}
                    <div ref={containerRef} className="hidden md:flex relative space-x-2">
                        {pillBounds && (
                            <motion.span
                                aria-hidden="true"
                                initial={false}
                                animate={{ left: pillBounds.left, right: pillBounds.right }}
                                transition={{
                                    left: {
                                        duration: 0.24,
                                        delay: pillBounds.movingRight ? 0.045 : 0,
                                        ease: [0.4, 0, 0.2, 1],
                                    },
                                    right: {
                                        duration: 0.24,
                                        delay: pillBounds.movingRight ? 0 : 0.045,
                                        ease: [0.4, 0, 0.2, 1],
                                    },
                                }}
                                className="absolute inset-y-0 rounded-full bg-[#2DD4BF]/15 shadow-[0_0_25px_rgba(45,212,191,0.25)] border border-[#2DD4BF]/25 pointer-events-none"
                            />
                        )}

                        {navItems.map((item, idx) => {
                            const isActive = idx === activeIndex;
                            return (
                                <Link
                                    key={item.label}
                                    ref={(el) => {
                                        linkRefs.current[idx] = el;
                                    }}
                                    href={item.href}
                                    className="relative px-5 py-2.5 rounded-full transition-colors duration-150 group z-10"
                                >
                                    <span className={`relative z-10 font-bold tracking-wider text-sm transition-colors duration-150 ${isActive ? 'text-white' : 'text-neutral-300 group-hover:text-white'}`}>
                                        {item.label}
                                    </span>
                                    {!isActive && (
                                        <span className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 bg-[#2DD4BF]/10 border border-[#2DD4BF]/15 transition-opacity duration-150 pointer-events-none" />
                                    )}
                                </Link>
                            );
                        })}
                    </div>

                    {/* Mobile menu button */}
                    <div className="md:hidden flex items-center">
                        <button
                            type="button"
                            onClick={() => setIsOpen(!isOpen)}
                            aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
                            aria-expanded={isOpen}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full text-neutral-300 hover:text-white hover:bg-white/5 hover:cursor-pointer transition-colors relative z-50 p-2"
                        >
                            <AnimatePresence mode="wait" initial={false}>
                                {isOpen ? (
                                    <motion.svg
                                        key="close-icon"
                                        initial={{ opacity: 0, scale: 0.75, filter: 'blur(4px)' }}
                                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.16, ease: 'easeOut' } }}
                                        exit={{ opacity: 0, scale: 0.75, filter: 'blur(4px)', transition: { duration: 0.09, ease: 'easeIn' } }}
                                        className="w-7 h-7"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                    </motion.svg>
                                ) : (
                                    <motion.svg
                                        key="menu-icon"
                                        initial={{ opacity: 0, scale: 0.75, filter: 'blur(4px)' }}
                                        animate={{ opacity: 1, scale: 1, filter: 'blur(0px)', transition: { duration: 0.16, ease: 'easeOut' } }}
                                        exit={{ opacity: 0, scale: 0.75, filter: 'blur(4px)', transition: { duration: 0.09, ease: 'easeIn' } }}
                                        className="w-7 h-7"
                                        fill="none"
                                        stroke="currentColor"
                                        viewBox="0 0 24 24"
                                    >
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                                    </motion.svg>
                                )}
                            </AnimatePresence>
                        </button>
                    </div>
                </div>

                {/* Expanded Mobile Menu — #7 Origin-aware menu: grows directly from top-right menu toggle */}
                <AnimatePresence>
                    {isOpen && (
                        <motion.div
                            initial={{ opacity: 0, scale: 0.92, y: -4 }}
                            animate={{ opacity: 1, scale: 1, y: 0, transition: { duration: 0.2, ease: [0.16, 1, 0.3, 1] } }}
                            exit={{ opacity: 0, scale: 0.92, y: -4, transition: { duration: 0.11, ease: 'easeIn' } }}
                            className="md:hidden origin-top-right overflow-hidden bg-[#0a0a0a]/95 backdrop-blur-xl rounded-3xl mt-4 border border-white/10 shadow-[0_0_40px_rgba(0,0,0,0.5)]"
                        >
                            <div className="flex flex-col p-4 gap-2">
                                {navItems.map((item, idx) => {
                                    const isActive = idx === activeIndex;
                                    return (
                                        <motion.div
                                            key={item.label}
                                            initial={{ opacity: 0, x: 8 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ duration: 0.16, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
                                        >
                                            <Link
                                                href={item.href}
                                                onClick={() => setIsOpen(false)}
                                                className={`px-6 py-4 rounded-2xl text-base font-bold tracking-wider transition-colors duration-150 flex items-center ${
                                                    isActive
                                                    ? 'text-[#2DD4BF] bg-[#2DD4BF]/10 border border-[#2DD4BF]/20 shadow-[0_0_20px_rgba(45,212,191,0.1)]'
                                                    : 'text-neutral-300 hover:text-white hover:bg-white/5 border border-transparent'
                                                }`}
                                            >
                                                {item.label}
                                            </Link>
                                        </motion.div>
                                    );
                                })}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </nav>
    );
}
