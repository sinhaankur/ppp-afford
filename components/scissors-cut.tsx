"use client";

// ScissorsCut — "how your rate gets cut up". A single horizontal bar sliced into
// proportional segments (each a share of the whole rate), with a pair of scissors
// cutting through it and % labels alternating above/below on leader lines — the
// editorial infographic style of the reference. Muted segments, one accent, calm type.
//
// Used as the hero of the "spread" section: the loan rate cut into cost-of-funds,
// risk + running costs, and the bank's margin. The scissors close once on reveal
// (reduced-motion: they're simply shown open, no travel).

import { useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

export interface CutSegment {
  key: string;
  label: string;
  pct: number; // share of the whole
  color: string;
}

export function ScissorsCut({
  segments,
  totalLabel,
  totalPct,
}: {
  segments: CutSegment[];
  totalLabel: string; // e.g. "your 5.5% rate"
  totalPct: number; // the whole the segments sum to (the loan rate)
}) {
  const reduce = useReducedMotion();
  const uid = useId();
  const total = totalPct || segments.reduce((s, x) => s + x.pct, 0) || 1;

  // Cumulative left-edge of each segment, as a %.
  let acc = 0;
  const laid = segments.map((s) => {
    const left = (acc / total) * 100;
    const width = (s.pct / total) * 100;
    acc += s.pct;
    return { ...s, left, width, mid: left + width / 2 };
  });

  // The scissors cut at the first internal boundary (cost-of-funds | the rest).
  const cutAt = laid.length > 1 ? (laid[0].left + laid[0].width) : 50;

  return (
    <div className="relative w-full">
      {/* labels ABOVE (odd segments) */}
      <div className="relative mb-2 h-14">
        {laid.map((s, i) =>
          i % 2 === 1 ? <Leader key={s.key} s={s} place="above" /> : null
        )}
      </div>

      {/* the bar */}
      <div className="relative flex h-5 w-full overflow-visible rounded-sm">
        {laid.map((s, i) => (
          <motion.div
            key={s.key}
            className="h-full first:rounded-l-sm last:rounded-r-sm"
            style={{ width: `${s.width}%`, background: s.color }}
            initial={reduce ? false : { scaleX: 0, transformOrigin: "left" }}
            whileInView={reduce ? undefined : { scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: 0.1 + i * 0.08, ease }}
          />
        ))}

        {/* the scissors, straddling the cut line */}
        <motion.div
          className="pointer-events-none absolute -top-1 bottom-0 z-10"
          style={{ left: `${cutAt}%`, translateX: "-50%" }}
          aria-hidden
        >
          <Scissors reduce={!!reduce} uid={uid} />
        </motion.div>
      </div>

      {/* labels BELOW (even segments) */}
      <div className="relative mt-2 h-14">
        {laid.map((s, i) =>
          i % 2 === 0 ? <Leader key={s.key} s={s} place="below" /> : null
        )}
      </div>

      <p className="mt-1 text-center text-[11px] text-paper/45">
        {totalLabel}, cut into who actually gets it
      </p>
    </div>
  );
}

function Leader({
  s,
  place,
}: {
  s: { label: string; pct: number; color: string; mid: number };
  place: "above" | "below";
}) {
  const clampedLeft = `clamp(2rem, ${s.mid}%, calc(100% - 2rem))`;
  return (
    <div
      className="absolute flex flex-col items-center text-center"
      style={{ left: clampedLeft, transform: "translateX(-50%)", width: "7.5rem" }}
    >
      {place === "above" ? (
        <>
          <span className="text-sm font-semibold tabular-nums" style={{ color: s.color }}>
            {s.pct}%
          </span>
          <span className="text-[10px] leading-tight text-paper/60">{s.label}</span>
          <span className="mt-0.5 h-5 w-px bg-white/15" />
        </>
      ) : (
        <>
          <span className="mb-0.5 h-5 w-px bg-white/15" />
          <span className="text-sm font-semibold tabular-nums" style={{ color: s.color }}>
            {s.pct}%
          </span>
          <span className="text-[10px] leading-tight text-paper/60">{s.label}</span>
        </>
      )}
    </div>
  );
}

// A pair of scissors as inline SVG — two blades + two finger loops. On reveal the
// blades close slightly, as if making the cut.
function Scissors({ reduce, uid }: { reduce: boolean; uid: string }) {
  return (
    <svg width="34" height="46" viewBox="0 0 34 46" fill="none" aria-hidden>
      {/* pivot */}
      <circle cx="17" cy="23" r="1.6" fill="#f7f5f0" />
      {/* upper (two blades) */}
      <motion.g
        style={{ transformOrigin: "17px 23px" }}
        initial={reduce ? false : { rotate: -9 }}
        whileInView={reduce ? undefined : { rotate: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.5, ease }}
      >
        <path d="M17 23 L7 3" stroke="#3b3f46" strokeWidth="3" strokeLinecap="round" />
        <path d="M17 23 L9 43" stroke="#d93b3b" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="9" cy="43" r="3.4" fill="none" stroke="#d93b3b" strokeWidth="2.2" />
      </motion.g>
      <motion.g
        style={{ transformOrigin: "17px 23px" }}
        initial={reduce ? false : { rotate: 9 }}
        whileInView={reduce ? undefined : { rotate: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.6, delay: 0.5, ease }}
      >
        <path d="M17 23 L27 3" stroke="#3b3f46" strokeWidth="3" strokeLinecap="round" />
        <path d="M17 23 L25 43" stroke="#d93b3b" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="25" cy="43" r="3.4" fill="none" stroke="#d93b3b" strokeWidth="2.2" />
      </motion.g>
    </svg>
  );
}
