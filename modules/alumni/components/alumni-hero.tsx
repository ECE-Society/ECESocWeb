"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { motion, AnimatePresence, PanInfo, useMotionValue, useSpring, useTransform, useVelocity } from "framer-motion";
import { ArrowUpRight, ChevronLeft, ChevronRight } from "lucide-react";
import { FiLinkedin } from "react-icons/fi";
import { TextDecode } from "@/modules/home/components/text-decode";
import { MagneticWrap } from "@/modules/home/components/magnetic-button";

export const featuredAlumni = [
  {
    name: "Shree K",
    lastName: "Nayar",
    role: "T. C. Chang Professor of Computer Science, Columbia University",
    description: "Shree K. Nayar is the T.C. Chang Professor of Computer Science at Columbia University and a global pioneer in computer vision and computational imaging. His groundbreaking innovations have transformed digital photography and smartphone imaging for billions of users worldwide. A member of the U.S. National Academy of Engineering, American Academy of Arts and Sciences, National Academy of Inventors, and Indian National Academy of Engineering, he is the recipient of the Okawa Prize, Funai Achievement Award, IEEE PAMI Distinguished Researcher Award, and the David Marr Prize. Beyond his research, he has mentored generations of students and entrepreneurs, fostering innovation through academia and technology ventures, while advancing the practical impact of computer vision worldwide.",
    image: "/images/alumni/Hero/Shree%20K%20Nayar.jpg",
    year: "Batch of 1984",
    linkedin: "https://www.linkedin.com/in/shree-nayar-54877989/",
    readMore: "https://en.wikipedia.org/wiki/Shree_K._Nayar",
  },
  {
    name: "Amit",
    lastName: "Chadha",
    role: "CEO and Managing Director, L&T Technology Services Limited",
    description: "Amit Chadha is the Chief Executive Officer and Managing Director of L&T Technology Services (LTTS) and a globally respected leader in engineering and technology services. A BIT Mesra alumnus, he played a key role in LTTS's successful IPO and its emergence as a leading global ER&D company. Recognized for his transformative leadership and contributions to industry, he is the recipient of the BIT Mesra Distinguished Alumni Award (2022) and the Indo-American Chamber of Commerce Corporate Leader of the Year Award (2023), while also serving in prominent leadership roles within NASSCOM's global technology ecosystem. Under his visionary guidance, LTTS continues to achieve critical milestones in digital engineering, AI-driven automation, and sustainability, driving technological innovation worldwide.",
    image: "/images/alumni/Hero/Amit%20Chadha.jpg",
    year: "Batch of 1996",
    linkedin: "https://www.linkedin.com/in/amit-chadha-1b6aa8/",
    readMore: "https://www.ltts.com/about-us/board-of-directors/mr-amit-chadha",
  },
  {
    name: "Jaya Singh",
    lastName: "Panda",
    role: "Chief, Learning & Development and Chief Diversity Officer, Tata Steel",
    description: "Jaya Singh Panda is the Chief Learning & Development Officer and Chief Diversity Officer at Tata Steel and a distinguished alumna of BIT Mesra. With over three decades of leadership experience, she has driven transformational initiatives across engineering, supply chain, quality management, and human resources. A champion of learning, inclusion, and workforce development, she leads Tata Steel’s talent and diversity agenda, impacting thousands of employees. As a member of the Board of Governors of the Board of Practical Training, Ministry of Education, and a key force behind the J. N. Tata Vocational Training Institute, she has made significant contributions to vocational education, skill development, and workforce empowerment in India.",
    image: "/images/alumni/Hero/Jaya%20Singh%20Panda.jpg",
    year: "Batch of 1989",
    linkedin: "https://www.linkedin.com/in/jaya-singh-panda-8084671/",
    readMore: "https://www.mjunction.in/jaya-singh-panda%20/",
  }
];

export function AlumniHero() {
  const [activeFeatured, setActiveFeatured] = useState(0);
  const [isHovered, setIsHovered] = useState(false);

  // #9 Velocity tilt on portrait drag
  const dragX = useMotionValue(0);
  const dragVelocity = useVelocity(dragX);
  const rawTilt = useTransform(dragVelocity, [-1200, 0, 1200], [-3.5, 0, 3.5]);
  const dragTilt = useSpring(rawTilt, { stiffness: 280, damping: 26 });

  useEffect(() => {
    if (isHovered) return;

    const interval = setInterval(() => {
      setActiveFeatured((prev) => (prev + 1) % featuredAlumni.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isHovered]);

  const nextProfile = () => {
    setActiveFeatured((prev) => (prev + 1) % featuredAlumni.length);
  };

  const prevProfile = () => {
    setActiveFeatured((prev) => (prev - 1 + featuredAlumni.length) % featuredAlumni.length);
  };

  // Tip 4: Rubber-band swipe/drag gesture on portrait
  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -45 || info.velocity.x < -280) {
      nextProfile();
    } else if (info.offset.x > 45 || info.velocity.x > 280) {
      prevProfile();
    }
  };

  const currentAlumnus = featuredAlumni[activeFeatured];

  return (
    <section className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-4 md:pt-24 md:pb-4 overflow-hidden">
      {/* Background Decorative Elements */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-[#2DD4BF]/5 blur-[120px] rounded-full -translate-y-1/2 translate-x-1/4 pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 w-[400px] h-[400px] bg-purple-500/5 blur-[100px] rounded-full translate-y-1/2 -translate-x-1/4 pointer-events-none"></div>

      <div className="absolute top-40 left-1/2 -translate-x-1/2 text-[180px] font-black text-white/[0.02] tracking-tighter select-none pointer-events-none leading-none uppercase">
        Legacy
      </div>

      {/* Mobile Section Badge */}
      <div className="flex items-center justify-center mb-8 lg:hidden relative z-10 w-full">
        <div className="inline-flex items-center px-4 py-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/5 backdrop-blur-sm">
          <span className="text-[#2DD4BF] text-[10px] font-black uppercase tracking-[0.3em]">
            <TextDecode text="Distinguished Alumni" immediate />
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center lg:items-start relative z-10">
        <div className="flex flex-col justify-start order-2 lg:order-1 lg:min-h-[700px] xl:min-h-[650px]">
          <AnimatePresence mode="wait">
            <motion.div
              key={`info-${activeFeatured}`}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] } }}
              exit={{ opacity: 0, y: -8, filter: "blur(4px)", transition: { duration: 0.13, ease: "easeIn" } }}
              className="space-y-8 flex flex-col items-center lg:items-start text-center lg:text-left"
            >
              <div className="hidden lg:flex items-center lg:justify-start gap-4">
                <div className="inline-flex items-center px-4 py-1.5 rounded-full border border-[#2DD4BF]/30 bg-[#2DD4BF]/5 backdrop-blur-sm">
                  <span className="text-[#2DD4BF] text-[10px] font-black uppercase tracking-[0.3em]">
                    <TextDecode text="Distinguished Alumni" immediate />
                  </span>
                </div>
              </div>

              <h1 className="text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-white leading-[1.1]">
                {currentAlumnus.name} <span className="text-[#2DD4BF]">{currentAlumnus.lastName}</span>
              </h1>

              <p className="text-lg md:text-xl text-neutral-300 max-w-xl leading-relaxed font-medium">
                {currentAlumnus.description}
              </p>

              {/* Magnetic CTA (#3) */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 pt-4">
                <MagneticWrap>
                  {(labelStyle) => (
                    <a
                      href={currentAlumnus.readMore.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 px-8 py-4 rounded-full bg-white text-[#080808] font-black uppercase tracking-widest text-xs hover:bg-[#2DD4BF] hover:shadow-[0_0_30px_rgba(45,212,191,0.5)] transition-all duration-200 active:scale-x-[1.02] active:scale-y-[0.97]"
                      onMouseEnter={() => setIsHovered(true)}
                      onMouseLeave={() => setIsHovered(false)}
                    >
                      <motion.span style={labelStyle} className="inline-flex items-center gap-2">
                        Read Full Bio
                        <ArrowUpRight className="w-4 h-4 text-[#080808]" />
                      </motion.span>
                    </a>
                  )}
                </MagneticWrap>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-col items-center gap-8 order-1 lg:order-2">
          <div className="relative w-full max-w-md touch-pan-y">
            <AnimatePresence mode="wait">
              <motion.div
                key={`image-${activeFeatured}`}
                drag="x"
                style={{ x: dragX, rotate: dragTilt }}
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.25}
                whileDrag={{ scale: 1.02 }}
                onDragStart={() => setIsHovered(true)}
                onDragEnd={handleDragEnd}
                initial={{ opacity: 0, scale: 0.95, filter: "blur(6px)" }}
                animate={{ opacity: 1, scale: 1, filter: "blur(0px)", transition: { duration: 0.26, ease: [0.16, 1, 0.3, 1] } }}
                exit={{ opacity: 0, scale: 0.96, filter: "blur(6px)", transition: { duration: 0.13, ease: "easeIn" } }}
                className="relative aspect-[4/5] rounded-2xl overflow-hidden border border-white/10 shadow-2xl group cursor-grab active:cursor-grabbing"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
              >
                <div className="absolute inset-0 bg-gradient-to-t from-[#080808]/90 via-[#080808]/30 to-transparent z-10 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="absolute inset-0 shimmer-surface"></div>
                <Image
                  src={currentAlumnus.image}
                  alt={`${currentAlumnus.name} ${currentAlumnus.lastName}`}
                  fill
                  draggable={false}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover group-hover:scale-[1.04] transition-transform duration-700 ease-out relative z-0"
                  priority
                />

                <div className="absolute bottom-6 left-6 right-6 z-20 flex justify-between items-end translate-y-0 opacity-100 lg:translate-y-4 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 transition-all duration-300">
                  <div>
                    <p className="text-[#2DD4BF] text-xs font-bold uppercase tracking-widest mb-1">{currentAlumnus.role}</p>
                    <p className="text-white text-lg font-medium">{currentAlumnus.name} {currentAlumnus.lastName}</p>
                  </div>
                  <div className="flex gap-3">
                    <a
                      href={currentAlumnus.linkedin}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${currentAlumnus.name} ${currentAlumnus.lastName} on LinkedIn`}
                      className="inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-white/15 bg-black/50 text-white transition-all duration-200 hover:border-[#2DD4BF]/60 hover:bg-[#2DD4BF]/20 hover:text-[#2DD4BF]"
                    >
                      <FiLinkedin size={18} />
                    </a>
                  </div>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* Navigation Buttons — anticipation wind-up, ease-in-out glide & zero bounce */}
          <div className="flex items-center gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.93, x: -2 }}
              onClick={prevProfile}
              className="min-w-[44px] min-h-[44px] p-3.5 rounded-full border border-white/15 hover:border-[#2DD4BF]/60 hover:bg-[#2DD4BF]/10 transition-colors duration-200 group cursor-pointer"
              aria-label="Previous distinguished alumnus"
            >
              <ChevronLeft className="w-5 h-5 text-neutral-300 group-hover:text-[#2DD4BF] transition-colors" />
            </motion.button>

            <div className="flex items-center gap-1 px-2">
              {featuredAlumni.map((item, i) => (
                <motion.button
                  type="button"
                  key={item.name}
                  whileTap={{ scaleX: 1.08, scaleY: 0.92 }}
                  onClick={() => setActiveFeatured(i)}
                  aria-label={`View profile of ${item.name} ${item.lastName}`}
                  className="p-2 flex items-center justify-center cursor-pointer rounded-full"
                >
                  {i === activeFeatured ? (
                    <motion.span
                      layoutId="alumni-hero-active-dot"
                      transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
                      className="block h-1.5 w-8 rounded-full bg-[#2DD4BF]"
                    />
                  ) : (
                    <span className="block h-1.5 w-2 rounded-full bg-white/25 hover:bg-white/50 transition-colors" />
                  )}
                </motion.button>
              ))}
            </div>

            <motion.button
              type="button"
              whileTap={{ scale: 0.93, x: 2 }}
              onClick={nextProfile}
              className="min-w-[44px] min-h-[44px] p-3.5 rounded-full border border-white/15 hover:border-[#2DD4BF]/60 hover:bg-[#2DD4BF]/10 transition-colors duration-200 group cursor-pointer"
              aria-label="Next distinguished alumnus"
            >
              <ChevronRight className="w-5 h-5 text-neutral-300 group-hover:text-[#2DD4BF] transition-colors" />
            </motion.button>
          </div>
        </div>
      </div>
    </section>
  );
}
