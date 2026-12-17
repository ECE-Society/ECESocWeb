'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { ReactNode } from 'react';

interface SectionRevealProps {
    children: ReactNode;
    className?: string;
    delay?: number;
    y?: number;
    mask?: boolean;
    immediate?: boolean;
    onViewportEnter?: () => void;
}

export const SectionReveal = ({
    children,
    className = '',
    delay = 0,
    y = 18,
    mask = true,
    immediate = false,
    onViewportEnter,
}: SectionRevealProps) => {
    const prefersReducedMotion = useReducedMotion();

    if (prefersReducedMotion || immediate) {
        return <div className={className}>{children}</div>;
    }

    // Tip 5 & Tip 9: Crisp masked wipe reveal under ~0.55s instead of slow plain fades
    const initialState = mask
        ? { opacity: 0.15, y, clipPath: 'inset(0% 0% 18% 0%)' }
        : { opacity: 0, y };

    const visibleState = mask
        ? { opacity: 1, y: 0, clipPath: 'inset(-48px -48px -48px -48px)' }
        : { opacity: 1, y: 0 };

    return (
        <motion.div
            initial={initialState}
            whileInView={visibleState}
            viewport={{ once: true, margin: '-60px' }}
            onViewportEnter={onViewportEnter}
            transition={{
                duration: 0.45,
                delay: Math.min(delay, 0.45),
                ease: [0.16, 1, 0.3, 1],
            }}
            className={className}
        >
            {children}
        </motion.div>
    );
};
