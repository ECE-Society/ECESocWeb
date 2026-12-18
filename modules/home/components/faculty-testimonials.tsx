'use client';

import { motion, AnimatePresence, PanInfo, useMotionValue, useSpring, useTransform, useVelocity } from 'framer-motion';
import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Quote } from 'lucide-react';
import { SectionReveal } from './section-reveal';
import { TextDecode } from './text-decode';

const testimonials = [
    {
        id: 1,
        name: "Dr. Sanjay Kumar",
        designation: "Head of ECE Department",
        quote: "The ECE Society has become a cornerstone of our department’s growth, consistently pushing the boundaries of technical excellence. Through meticulously organized workshops and innovative projects, the society has significantly enriched our students' practical skills. Their unwavering commitment to fostering a culture of research, hardware prototyping, and professional development is truly commendable and vital for our future engineers.",
    },
    {
        id: 2,
        name: "Dr. Richa Mishra",
        designation: "Assistant Professor, ECE Department",
        quote: "As a Teacher, I take immense pride in witnessing the enthusiasm, dedication, and technical spirit demonstrated by our students through the ECE Society. The society has provided an excellent platform for learning, innovation, and personal growth, encouraging students to explore their potential beyond academics. Their active participation in workshops, projects, and research activities reflects their commitment to excellence and continuous learning. I sincerely appreciate the efforts of every student involved and extend my best wishes for their future endeavors. May they continue to innovate, achieve new milestones, and make meaningful contributions to the field of engineering and society at large.",
    },
];

export const FacultyTestimonials = () => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [direction, setDirection] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    // #9 Velocity tilt during drag
    const dragX = useMotionValue(0);
    const dragVelocity = useVelocity(dragX);
    const rawTilt = useTransform(dragVelocity, [-1200, 0, 1200], [-3, 0, 3]);
    const dragTilt = useSpring(rawTilt, { stiffness: 280, damping: 26 });

    const nextSlide = () => {
        setDirection(1);
        setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    };

    const prevSlide = () => {
        setDirection(-1);
        setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
    };

    // Tip 4: Rubber-band drag gesture past bounds
    const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
        if (info.offset.x < -50 || info.velocity.x < -300) {
            nextSlide();
        } else if (info.offset.x > 50 || info.velocity.x > 300) {
            prevSlide();
        }
    };

    useEffect(() => {
        if (!isPaused) {
            const timer = setInterval(nextSlide, 9000);
            return () => clearInterval(timer);
        }
    }, [isPaused]);

    // Crisp blur-crossfade with shorter exit (~50% faster than entrance) and zero bounce
    const variants = {
        enter: (direction: number) => ({
            x: direction > 0 ? 70 : -70,
            opacity: 0,
            scale: 0.96,
            filter: 'blur(6px)'
        }),
        center: {
            zIndex: 1,
            x: 0,
            opacity: 1,
            scale: 1,
            filter: 'blur(0px)',
            transition: {
                x: { duration: 0.28, ease: [0.4, 0, 0.2, 1] as const },
                opacity: { duration: 0.24, ease: 'easeOut' as const },
                scale: { duration: 0.26, ease: [0.16, 1, 0.3, 1] as const },
                filter: { duration: 0.24 }
            }
        },
        exit: (direction: number) => ({
            zIndex: 0,
            x: direction < 0 ? 55 : -55,
            opacity: 0,
            scale: 0.96,
            filter: 'blur(6px)',
            transition: {
                x: { duration: 0.14, ease: 'easeIn' as const },
                opacity: { duration: 0.12, ease: 'easeIn' as const },
                scale: { duration: 0.14 },
                filter: { duration: 0.12 }
            }
        })
    };

    return (
        <section className="relative py-10 lg:py-16 px-4 sm:px-8 overflow-hidden bg-[#080808] section-glow-bottom">
            <div className="max-w-[1800px] mx-auto px-2 sm:px-14 md:px-12 lg:px-16">
                {/* Section Header */}
                <SectionReveal className="text-center mb-12">
                    <div className="flex flex-col gap-6 items-center">
                        <span className="text-[#2DD4BF] font-black tracking-[0.3em] uppercase text-xs">
                            <TextDecode text="Faculty Insights" />
                        </span>
                        <h2 className="text-5xl md:text-6xl lg:text-7xl font-black text-white leading-tight">
                            Wisdom from <br />
                            <span className="text-[#2DD4BF]">Our Mentors</span>
                        </h2>
                    </div>
                    <p className="text-neutral-300 text-lg md:text-xl leading-relaxed mt-8 font-medium max-w-2xl mx-auto text-center">
                        Guidance and perspectives from the academic pillars supporting our technical journey.
                    </p>
                </SectionReveal>

                {/* Carousel Container */}
                <div className="relative min-h-[400px] lg:min-h-[500px] flex items-center justify-center mb-0">
                    {/* Testimonial Stage — Tip 4: Elastic rubber-band drag wired up */}
                    <div
                        className="relative w-full max-w-5xl h-[540px] sm:h-[460px] md:h-[450px] lg:h-[460px] touch-pan-y"
                        onMouseEnter={() => setIsPaused(true)}
                        onMouseLeave={() => setIsPaused(false)}
                    >
                        <AnimatePresence initial={false} custom={direction} mode="popLayout">
                            <motion.div
                                key={currentIndex}
                                custom={direction}
                                variants={variants}
                                initial="enter"
                                animate="center"
                                exit="exit"
                                drag="x"
                                style={{ x: dragX, rotate: dragTilt }}
                                dragConstraints={{ left: 0, right: 0 }}
                                dragElastic={0.25}
                                whileDrag={{ scale: 1.02 }}
                                onDragEnd={handleDragEnd}
                                className="absolute inset-0 cursor-grab active:cursor-grabbing"
                            >
                                <div className="h-full w-full bg-[#0A0A0A]/50 backdrop-blur-3xl rounded-[3rem] border border-white/10 relative overflow-hidden group">
                                    {/* Decorative Quote Icon */}
                                    <Quote className="absolute -top-10 -left-10 w-48 h-48 text-[#2DD4BF]/5 -rotate-12 transition-transform duration-500 group-hover:rotate-0 group-hover:scale-110 pointer-events-none" />

                                    {/* Quote Text */}
                                    <div className="absolute top-0 left-0 right-0 bottom-[150px] sm:bottom-[160px] md:bottom-[180px] flex flex-col px-6 sm:px-10 md:px-16 pt-12 pb-4 overflow-y-auto no-scrollbar">
                                        <p className="text-sm sm:text-base md:text-lg lg:text-xl font-medium text-white/95 leading-relaxed italic max-w-3xl text-left mx-auto w-full my-auto select-none">
                                            &ldquo;{testimonials[currentIndex].quote}&rdquo;
                                        </p>
                                    </div>

                                    {/* Metadata & Navigation */}
                                    <div className="absolute bottom-6 left-0 right-0 flex flex-col items-center gap-4 w-full">
                                        <div className="flex items-center justify-center w-full max-w-[32rem] pointer-events-auto relative px-4">
                                            {/* Left Arrow — Tip 8 & Tip 19 */}
                                            <button
                                                type="button"
                                                aria-label="Previous faculty testimonial"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    prevSlide();
                                                }}
                                                className="absolute left-2 sm:left-4 md:left-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-white/80 hover:text-[#2DD4BF] hover:border-[#2DD4BF]/60 hover:bg-[#2DD4BF]/10 cursor-pointer transition-all duration-200 backdrop-blur-md group z-10"
                                            >
                                                <ChevronLeft className="w-6 h-6 md:w-8 md:h-8 group-hover:-translate-x-0.5 transition-transform" />
                                            </button>

                                            {/* Faculty Info — follow-through settles slightly behind quote */}
                                            <motion.div
                                                initial={{ opacity: 0.4, y: 6 }}
                                                animate={{ opacity: 1, y: 0 }}
                                                transition={{ duration: 0.22, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                                                className="text-center px-12 sm:px-16 md:px-20 w-full h-[100px] flex flex-col justify-center items-center"
                                            >
                                                <h4 className="text-[#2DD4BF] font-black text-lg md:text-xl uppercase tracking-tight mb-1 line-clamp-2">
                                                    {testimonials[currentIndex].name}
                                                </h4>
                                                <span className="text-neutral-400 font-bold uppercase text-[10px] md:text-xs tracking-[0.2em] line-clamp-3">
                                                    {testimonials[currentIndex].designation}
                                                </span>
                                            </motion.div>

                                            {/* Right Arrow */}
                                            <button
                                                type="button"
                                                aria-label="Next faculty testimonial"
                                                onClick={(e) => {
                                                    e.stopPropagation();
                                                    nextSlide();
                                                }}
                                                className="absolute right-2 sm:right-4 md:right-0 top-1/2 -translate-y-1/2 w-11 h-11 sm:w-12 sm:h-12 md:w-14 md:h-14 rounded-full bg-white/5 border border-white/15 flex items-center justify-center text-white/80 hover:text-[#2DD4BF] hover:border-[#2DD4BF]/60 hover:bg-[#2DD4BF]/10 cursor-pointer transition-all duration-200 backdrop-blur-md group z-10"
                                            >
                                                <ChevronRight className="w-6 h-6 md:w-8 md:h-8 group-hover:translate-x-0.5 transition-transform" />
                                            </button>
                                        </div>

                                        {/* Pagination Dots — ease-in-out glide with subtle press squash-stretch & zero bounce */}
                                        <div className="flex gap-1 items-center justify-center pointer-events-auto">
                                            {testimonials.map((item, i) => (
                                                <motion.button
                                                    type="button"
                                                    key={item.id}
                                                    whileTap={{ scaleX: 1.08, scaleY: 0.92 }}
                                                    aria-label={`View testimonial from ${item.name}`}
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setDirection(i > currentIndex ? 1 : -1);
                                                        setCurrentIndex(i);
                                                    }}
                                                    className="p-2 flex items-center justify-center cursor-pointer rounded-full"
                                                >
                                                    {i === currentIndex ? (
                                                        <motion.span
                                                            layoutId="testimonial-active-dot"
                                                            transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
                                                            className="block h-1.5 w-10 rounded-full bg-[#2DD4BF]"
                                                        />
                                                    ) : (
                                                        <span className="block h-1.5 w-2 rounded-full bg-white/25 hover:bg-white/45 transition-colors" />
                                                    )}
                                                </motion.button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </motion.div>
                        </AnimatePresence>
                    </div>
                </div>
            </div>

            {/* Background Accents */}
            <div className="absolute top-1/2 left-0 -translate-y-1/2 w-[30%] h-full bg-[#2DD4BF]/5 blur-[150px] rounded-full pointer-events-none" />
            <div className="absolute top-1/2 right-0 -translate-y-1/2 w-[30%] h-full bg-[#2DD4BF]/5 blur-[150px] rounded-full pointer-events-none" />
        </section>
    );
};
