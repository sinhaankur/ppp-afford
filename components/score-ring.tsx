"use client";

// The affordability score as a gold ring on the felt. `animate` counts up once
// (the verdict card); without it the ring simply eases to each new value, which
// is what the live card on step 1 needs while a slider is being dragged.

import { motion, useReducedMotion } from "framer-motion";
import { useCountUp } from "@/lib/use-count-up";

export function ScoreRing({
  score,
  grade,
  size = 132,
  animate = true,
  duration = 0.9,
}: {
  score: number;
  grade: string;
  size?: number;
  animate?: boolean;
  duration?: number;
}) {
  const reduce = useReducedMotion();
  const clamped = Math.max(0, Math.min(100, score));
  const counted = useCountUp(animate ? clamped : 0, 900);
  const shown = Math.round(animate && !reduce ? counted : clamped);

  const r = 43;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  return (
    <div
      role="img"
      aria-label={`Affordability score ${Math.round(clamped)} out of 100, grade ${grade}`}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(251,246,234,0.16)" strokeWidth="7" />
        {animate && !reduce ? (
          <motion.circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#D7A03A"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            initial={{ strokeDashoffset: c }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration, ease: [0.16, 1, 0.3, 1] }}
          />
        ) : (
          <circle
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="#D7A03A"
            strokeWidth="7"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            style={{
              transition: reduce ? undefined : "stroke-dashoffset 0.45s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          />
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" aria-hidden="true">
        <span
          className="font-display font-semibold leading-none text-paper tabular-nums"
          style={{ fontSize: Math.round(size * 0.34) }}
        >
          {shown}
        </span>
        <span
          className="mt-1 font-mono uppercase tracking-[0.16em] text-gold"
          style={{ fontSize: Math.max(9, Math.round(size * 0.075)) }}
        >
          grade {grade}
        </span>
      </div>
    </div>
  );
}
