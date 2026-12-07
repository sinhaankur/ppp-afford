"use client";

// FinePrintContract — an original SVG homage to the editorial image of two tiny figures
// signing a contract at the near edge of a vast page of fine print that recedes into the
// distance like a runway. The metaphor: the signing is tiny, the terms are endless. Used
// as the header art for the "Edge cases / what you're really signing" idea.
//
// Drawn entirely in code (no raster asset), light editorial palette to sit on the bright
// panel. The fine-print "road" is rows of short tick-marks laid in perspective; density
// and length shrink toward the horizon. Reduced-motion safe (the faint drift is the only
// motion and it's disabled under prefers-reduced-motion).

import { useMemo } from "react";
import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

export function FinePrintContract({ className = "" }: { className?: string }) {
  const reduce = useReducedMotion();

  // Build perspective rows of fine print. Each row sits at a y; width narrows and the
  // ticks get shorter/closer as rows approach the vanishing point near the top.
  const rows = useMemo(() => {
    const out: { y: number; left: number; right: number; ticks: number; opacity: number; gap: number }[] = [];
    const N = 34;
    const cx = 150; // centre line (viewBox 300 wide)
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1); // 0 = horizon (top), 1 = foreground (bottom)
      const y = 70 + t * 150; // rows run from y=70 down to y=220
      const halfWidth = 10 + t * 138; // narrow at horizon, wide in front
      const ticks = Math.round(6 + t * 26);
      const opacity = 0.12 + t * 0.5;
      const gap = 1 + t * 1.4;
      out.push({ y, left: cx - halfWidth, right: cx + halfWidth, ticks, opacity, gap });
    }
    return out;
  }, []);

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-black/10 bg-[#f6f1e8] ${className}`}>
      <svg viewBox="0 0 300 230" className="block w-full" role="img" aria-label="Two tiny figures signing a contract at the edge of an endless page of fine print">
        {/* soft sky / paper gradient toward the horizon */}
        <defs>
          <linearGradient id="fp-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#f6f1e8" />
            <stop offset="0.5" stopColor="#efe8db" />
            <stop offset="1" stopColor="#f6f1e8" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="300" height="230" fill="url(#fp-sky)" />

        {/* the receding fine-print road */}
        <motion.g
          initial={reduce ? false : { opacity: 0 }}
          whileInView={reduce ? undefined : { opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.8, ease }}
        >
          {rows.map((r, ri) => {
            const line: JSX.Element[] = [];
            const span = r.right - r.left;
            // Each row is a sequence of short "word" ticks with gaps, like justified text.
            let x = r.left;
            let k = 0;
            while (x < r.right && k < 60) {
              const w = Math.min(r.gap * (1.2 + ((ri + k) % 4) * 0.5), r.right - x);
              line.push(
                <rect
                  key={k}
                  x={x}
                  y={r.y}
                  width={Math.max(0.6, w)}
                  height={Math.max(0.5, 0.6 + (ri / rows.length) * 1.1)}
                  rx={0.3}
                  fill="#2b2b2b"
                  opacity={r.opacity}
                />
              );
              x += w + r.gap * (0.9 + ((ri + k) % 3) * 0.4);
              k++;
            }
            // justify-ish: nudge the whole row's ticks is already within [left,right]
            void span;
            return <g key={ri}>{line}</g>;
          })}
        </motion.g>

        {/* the desk at the near edge + two tiny figures signing */}
        <motion.g
          initial={reduce ? false : { opacity: 0, y: 6 }}
          whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.5, ease }}
        >
          {/* desk slab, catching a little light */}
          <polygon points="112,70 188,70 196,82 104,82" fill="#dfcf9f" stroke="#b89b57" strokeWidth="0.6" />
          <polygon points="104,82 196,82 196,85 104,85" fill="#c9b57e" />
          {/* a sheet on the desk */}
          <rect x="132" y="71" width="30" height="9" rx="0.8" fill="#fbf8f2" stroke="#cbbf9a" strokeWidth="0.4" transform="rotate(-3 147 75)" />

          {/* figure A — seated left, leaning in to sign */}
          <g fill="#2b2b2b">
            <circle cx="126" cy="60" r="3" />
            <path d="M121 76 Q122 64 126 63 Q131 64 131 72 L131 76 Z" />
            <rect x="124" y="74" width="2" height="7" rx="1" />
            <rect x="128" y="74" width="2" height="7" rx="1" />
            {/* arm reaching to the sheet */}
            <path d="M129 66 L140 73" stroke="#2b2b2b" strokeWidth="1.6" strokeLinecap="round" />
          </g>

          {/* figure B — standing right, a hand extended */}
          <g fill="#3a3a3a">
            <circle cx="172" cy="56" r="3" />
            <path d="M167 76 Q168 60 172 59 Q177 60 177 74 L177 76 Z" />
            <rect x="170" y="74" width="2" height="7" rx="1" />
            <rect x="174" y="74" width="2" height="7" rx="1" />
            <path d="M170 64 L159 71" stroke="#3a3a3a" strokeWidth="1.6" strokeLinecap="round" />
          </g>

          {/* a thin pen glint */}
          <line x1="140" y1="73" x2="144" y2="75" stroke="#b89b57" strokeWidth="0.8" strokeLinecap="round" />
        </motion.g>

        {/* a soft long shadow pulling the eye down the page */}
        <polygon points="150,84 142,230 158,230" fill="#000000" opacity="0.04" />
      </svg>

      {/* caption overlay, bottom-left — editorial label */}
      <div className="pointer-events-none absolute bottom-2 left-3 right-3 flex items-end justify-between">
        <span className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/40">
          what you&apos;re really signing
        </span>
        <span className="text-[9px] text-ink/35">the small print never ends</span>
      </div>
    </div>
  );
}
