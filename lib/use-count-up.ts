"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Count a number up from 0 to `target` with house easing, once it mounts.
 * Respects prefers-reduced-motion (jumps straight to target). Game-like but calm.
 */
export function useCountUp(target: number, durationMs = 900): number {
  const [value, setValue] = useState(0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    if (reduce || !isFinite(target)) {
      setValue(target);
      return;
    }

    const start = performance.now();
    const ease = (t: number) => 1 - Math.pow(1 - t, 3); // cubic-out, house feel

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      setValue(target * ease(t));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [target, durationMs]);

  return value;
}
