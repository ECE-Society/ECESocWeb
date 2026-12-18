'use client';

import { ReactNode, useRef } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring, type MotionValue } from 'framer-motion';

interface MagneticWrapProps {
    children: (labelStyle: { x: MotionValue<number> | number; y: MotionValue<number> | number }) => ReactNode;
    className?: string;
    strength?: number;
}

/**
 * Magnetic button container (#3): outer pill leans toward cursor,
 * while the inner label receives extra parallax pull.
 */
export function MagneticWrap({ children, className = 'inline-block', strength = 6 }: MagneticWrapProps) {
    const ref = useRef<HTMLDivElement | null>(null);
    const prefersReducedMotion = useReducedMotion();

    const outerX = useMotionValue(0);
    const outerY = useMotionValue(0);
    const innerX = useMotionValue(0);
    const innerY = useMotionValue(0);

    const springConfig = { stiffness: 320, damping: 24, mass: 0.6 };
    const sx = useSpring(outerX, springConfig);
    const sy = useSpring(outerY, springConfig);
    const lx = useSpring(innerX, springConfig);
    const ly = useSpring(innerY, springConfig);

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (prefersReducedMotion || !ref.current) return;
        const rect = ref.current.getBoundingClientRect();
        const relX = (e.clientX - (rect.left + rect.width / 2)) / (rect.width / 2);
        const relY = (e.clientY - (rect.top + rect.height / 2)) / (rect.height / 2);

        outerX.set(relX * strength);
        outerY.set(relY * (strength * 0.7));
        innerX.set(relX * (strength * 0.6));
        innerY.set(relY * (strength * 0.45));
    };

    const handleMouseLeave = () => {
        outerX.set(0);
        outerY.set(0);
        innerX.set(0);
        innerY.set(0);
    };

    return (
        <motion.div
            ref={ref}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={prefersReducedMotion ? undefined : { x: sx, y: sy }}
            className={className}
        >
            {children(prefersReducedMotion ? { x: 0, y: 0 } : { x: lx, y: ly })}
        </motion.div>
    );
}
