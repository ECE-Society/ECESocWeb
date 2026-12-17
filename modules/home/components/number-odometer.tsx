'use client';

import { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';

interface NumberOdometerProps {
    value: number | string;
    prefix?: string;
    suffix?: string;
    immediate?: boolean;
    className?: string;
}

const DIGIT_ROW_HEIGHT_EM = 1.2;

function OdometerDigit({ digit, animate }: { digit: number; animate: boolean }) {
    return (
        <span
            className="relative inline-flex items-start overflow-hidden align-middle select-none"
            style={{ height: `${DIGIT_ROW_HEIGHT_EM}em`, lineHeight: `${DIGIT_ROW_HEIGHT_EM}em` }}
        >
            <motion.span
                initial={false}
                animate={{ y: animate ? `${-digit * DIGIT_ROW_HEIGHT_EM}em` : '0em' }}
                transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col shrink-0 will-change-transform"
            >
                {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                    <span
                        key={n}
                        className="flex items-center justify-center shrink-0 tabular-nums"
                        style={{ height: `${DIGIT_ROW_HEIGHT_EM}em`, lineHeight: `${DIGIT_ROW_HEIGHT_EM}em` }}
                    >
                        {n}
                    </span>
                ))}
            </motion.span>
        </span>
    );
}

/**
 * Rolls each numeric digit vertically into place like a mechanical odometer (#2).
 * Uses explicit em offsets instead of % so flexbox stretching never clips digits mid-scroll.
 */
export function NumberOdometer({ value, prefix = '', suffix = '', immediate = false, className = '' }: NumberOdometerProps) {
    const ref = useRef<HTMLSpanElement | null>(null);
    const isInView = useInView(ref, { once: true, amount: 'some' });
    const prefersReducedMotion = useReducedMotion();
    const [hasActivated, setHasActivated] = useState(false);

    useEffect(() => {
        if (immediate || isInView) {
            const frame = requestAnimationFrame(() => setHasActivated(true));
            return () => cancelAnimationFrame(frame);
        }
    }, [immediate, isInView]);

    const strValue = String(value);
    const fullLabel = `${prefix}${strValue}${suffix}`;

    if (prefersReducedMotion) {
        return <span className={className}>{fullLabel}</span>;
    }

    return (
        <span ref={ref} aria-label={fullLabel} className={`inline-flex items-center tabular-nums ${className}`}>
            {prefix && <span aria-hidden="true">{prefix}</span>}
            {strValue.split('').map((char, idx) => {
                const parsed = Number(char);
                if (!Number.isNaN(parsed) && char >= '0' && char <= '9') {
                    return <OdometerDigit key={`${idx}-d`} digit={parsed} animate={hasActivated} />;
                }
                return (
                    <span key={`${idx}-c`} aria-hidden="true">
                        {char}
                    </span>
                );
            })}
            {suffix && <span aria-hidden="true">{suffix}</span>}
        </span>
    );
}
