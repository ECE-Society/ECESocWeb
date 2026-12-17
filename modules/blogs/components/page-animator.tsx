"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ReactNode } from "react";

export function PageAnimator({ children }: { children: ReactNode }) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className="w-full h-full">{children}</div>;
  }

  // Tip 5, Tip 9 & Tip 11: Immediate text presence with crisp masked wipe settle (<350ms)
  return (
    <motion.div
      className="w-full h-full"
      initial={{ opacity: 0.4, y: 12, clipPath: "inset(0% 0% 8% 0%)" }}
      animate={{ opacity: 1, y: 0, clipPath: "inset(-24px -24px -24px -24px)" }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}
