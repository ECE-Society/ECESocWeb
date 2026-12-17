'use client';

import { useEffect, useRef, useState } from 'react';
import { useInView, useReducedMotion } from 'framer-motion';

const SCRAMBLE_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

interface TextDecodeProps {
    text: string;
    className?: string;
    duration?: number;
    immediate?: boolean;
}

/**
 * Rapidly decodes letters left-to-right in ~200ms without numbers or symbols,
 * cleanly resetting on unmount/StrictMode so text never freezes scrambled.
 */
export function TextDecode({ text, className = '', duration = 200, immediate = false }: TextDecodeProps) {
    const ref = useRef<HTMLSpanElement | null>(null);
    const isInView = useInView(ref, { once: true, amount: 'some' });
    const prefersReducedMotion = useReducedMotion();
    const [displayText, setDisplayText] = useState(text);
    const hasCompletedRef = useRef(false);

    useEffect(() => {
        if (prefersReducedMotion || hasCompletedRef.current) {
            setDisplayText(text);
            return;
        }
        if (!immediate && !isInView) return;

        let cancelled = false;
        let frameId = 0;
        const startTime = performance.now();

        const finish = () => {
            if (cancelled) return;
            hasCompletedRef.current = true;
            setDisplayText(text);
        };

        const safetyTimer = window.setTimeout(finish, duration + 40);

        const update = (now: number) => {
            if (cancelled) return;

            const elapsed = now - startTime;
            const progress = Math.min(elapsed / duration, 1);
            const resolvedCount = Math.max(1, Math.floor(progress * text.length));

            if (progress >= 1) {
                finish();
                return;
            }

            let output = '';
            for (let i = 0; i < text.length; i++) {
                const ch = text[i];
                if (!/[A-Za-z]/.test(ch) || i < resolvedCount) {
                    output += ch;
                } else {
                    const randIdx = Math.floor((now / 24 + i * 7) % SCRAMBLE_LETTERS.length);
                    const letter = SCRAMBLE_LETTERS[randIdx];
                    output += ch === ch.toLowerCase() ? letter.toLowerCase() : letter;
                }
            }

            setDisplayText(output);
            frameId = requestAnimationFrame(update);
        };

        frameId = requestAnimationFrame(update);

        return () => {
            cancelled = true;
            cancelAnimationFrame(frameId);
            window.clearTimeout(safetyTimer);
            setDisplayText(text);
        };
    }, [text, duration, immediate, isInView, prefersReducedMotion]);

    return (
        <span ref={ref} aria-label={text} className={className}>
            <span aria-hidden="true">{displayText}</span>
        </span>
    );
}
