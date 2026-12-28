"use client";

// The three-step track. A dark felt tile marks where you are, a gold tick marks
// where you've been, and steps 2–3 stay dashed until there's a salary to score.

import { cn } from "@/lib/utils";

export type Step = 1 | 2 | 3;

const STEPS: { n: Step; label: string; short: string }[] = [
  { n: 1, label: "Your details", short: "Details" },
  { n: 2, label: "Your results", short: "Results" },
  { n: 3, label: "Explore", short: "Explore" },
];

export function GameStepper({
  step,
  ready,
  onGo,
}: {
  step: Step;
  ready: boolean;
  onGo: (s: Step) => void;
}) {
  return (
    <nav aria-label="Progress" className="mt-5 grid grid-cols-3 gap-2 sm:gap-3">
      {STEPS.map((s) => {
        const done = step > s.n;
        const current = step === s.n;
        const locked = s.n > 1 && !ready;
        return (
          <button
            key={s.n}
            type="button"
            onClick={() => !locked && !current && onGo(s.n)}
            disabled={locked}
            aria-current={current ? "step" : undefined}
            aria-disabled={locked || current}
            className={cn(
              "group flex items-center gap-2 rounded-xl border px-2.5 py-2.5 text-left transition-all duration-200 ease-house sm:gap-3 sm:px-4 sm:py-3",
              current
                ? "border-felt bg-felt text-paper shadow-[0_12px_24px_-14px_rgba(11,42,33,0.95)]"
                : done
                ? "border-ink/15 bg-sheet text-ink hover:-translate-y-0.5 hover:border-ink/35"
                : "border-dashed border-ink/20 bg-transparent text-ink/65",
              locked && "cursor-not-allowed opacity-55",
              current && "cursor-default"
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "grid h-7 w-7 shrink-0 place-items-center rounded-full font-display text-[13px] font-semibold sm:h-8 sm:w-8 sm:text-base",
                current
                  ? "bg-gold text-felt"
                  : done
                  ? "bg-gold text-felt"
                  : "bg-ink/10 text-ink/65"
              )}
            >
              {done ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                s.n
              )}
            </span>
            <span className="min-w-0">
              <span
                className={cn(
                  "block font-mono text-[9px] uppercase tracking-[0.18em] sm:text-[10px]",
                  current ? "text-gold" : "text-ink/50"
                )}
              >
                Step {s.n}
              </span>
              <span className="block text-[12px] font-medium leading-tight sm:text-sm">
                <span className="sm:hidden">{s.short}</span>
                <span className="hidden sm:inline">{s.label}</span>
              </span>
            </span>
          </button>
        );
      })}
    </nav>
  );
}
