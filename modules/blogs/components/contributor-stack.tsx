'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';

interface ContributorStackProps {
    contributors: string[];
}

/**
 * Overlapping avatar circles that fan out cleanly when hovered or focused (#5 Avatar fan-out).
 */
export function ContributorStack({ contributors }: ContributorStackProps) {
    const [expanded, setExpanded] = useState(false);

    return (
        <div
            className="flex flex-col gap-5"
            onMouseEnter={() => setExpanded(true)}
            onMouseLeave={() => setExpanded(false)}
            onFocus={() => setExpanded(true)}
            onBlur={() => setExpanded(false)}
        >
            {/* Overlapping Avatar Stack that fans apart smoothly on hover */}
            <div className="flex items-center min-h-[48px]">
                {contributors.map((contributor, index) => {
                    const baseOverlap = index === 0 ? 0 : -12;
                    const fannedGap = index === 0 ? 0 : 10;

                    return (
                        <motion.div
                            key={contributor}
                            animate={{
                                marginLeft: expanded ? fannedGap : baseOverlap,
                                scale: expanded ? 1.05 : 1,
                            }}
                            transition={{ duration: 0.24, ease: [0.4, 0, 0.2, 1] }}
                            title={contributor}
                            className="relative group/avatar flex items-center"
                            style={{ zIndex: contributors.length - index }}
                        >
                            <div className="w-11 h-11 rounded-full bg-[#191a1a] border-2 border-[#080808] flex items-center justify-center text-sm font-bold text-tertiary-fixed ring-1 ring-outline-variant/40 shadow-lg transition-colors duration-200 group-hover/avatar:border-[#2DD4BF]/70">
                                {contributor.trim().charAt(0)}
                            </div>
                        </motion.div>
                    );
                })}
            </div>

            {/* Contributor names remain always readable & highlight gently with stack hover */}
            <div className="flex flex-wrap gap-3">
                {contributors.map((contributor) => (
                    <span
                        key={`${contributor}-name`}
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-sm font-medium border transition-all duration-200 ${
                            expanded
                                ? 'bg-white/[0.06] border-[#2DD4BF]/30 text-white'
                                : 'bg-surface-container border-white/5 text-on-surface-variant'
                        }`}
                    >
                        {contributor.trim()}
                    </span>
                ))}
            </div>
        </div>
    );
}
