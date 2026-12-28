"use client";

// Explore navigation: every topic visible at once instead of hidden behind
// nested accordions. A sticky table of contents on desktop, grouped chips on
// mobile, and a prev / next pager under each panel so the story reads in order.

import { EXPLORE_GROUPS, EXPLORE_PANELS } from "@/lib/explore";
import { cn } from "@/lib/utils";

export function ExploreSidebar({
  active,
  onPick,
  onBack,
}: {
  active: string;
  onPick: (id: string) => void;
  onBack: () => void;
}) {
  return (
    <nav aria-label="Explore topics" className="sticky top-6 hidden lg:block">
      <div className="rounded-2xl border border-ink/10 bg-sheet/80 p-3">
        {EXPLORE_GROUPS.map((g, gi) => (
          <div
            key={g.id}
            className={cn("px-1 py-3", gi === 0 && "pt-1", gi === EXPLORE_GROUPS.length - 1 && "pb-1", gi > 0 && "border-t border-ink/10")}
          >
            <div className="px-2 font-mono text-[9px] uppercase tracking-[0.2em] text-ink/55">{g.label}</div>
            <ul className="mt-1.5 space-y-0.5">
              {g.panels.map((p) => {
                const on = p.id === active;
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => onPick(p.id)}
                      aria-current={on ? "true" : undefined}
                      className={cn(
                        "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] transition-colors duration-150",
                        on
                          ? "bg-felt font-medium text-paper"
                          : "text-ink/75 hover:bg-ink/[0.06] hover:text-ink"
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn("h-1.5 w-1.5 shrink-0 rounded-full", on ? "bg-gold" : "bg-ink/20")}
                      />
                      {p.label}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
        <div className="mt-1 border-t border-ink/10 px-2 pb-1 pt-3">
          <button
            type="button"
            onClick={onBack}
            className="text-[12px] font-medium text-ink/65 underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink"
          >
            ← Back to results
          </button>
        </div>
      </div>
    </nav>
  );
}

export function ExploreChips({
  active,
  onPick,
}: {
  active: string;
  onPick: (id: string) => void;
}) {
  return (
    <nav aria-label="Explore topics" className="rounded-2xl border border-ink/10 bg-sheet/80 p-3.5 lg:hidden">
      {EXPLORE_GROUPS.map((g, gi) => (
        <div key={g.id} className={cn(gi > 0 && "mt-3 border-t border-ink/10 pt-3")}>
          <div className="font-mono text-[9px] uppercase tracking-[0.2em] text-ink/55">{g.label}</div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {g.panels.map((p) => {
              const on = p.id === active;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onPick(p.id)}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150",
                    on
                      ? "border-felt bg-felt text-paper"
                      : "border-ink/15 bg-paper text-ink/75 hover:border-ink/35 hover:text-ink"
                  )}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );
}

export function PanelPager({
  active,
  onPick,
  onBack,
}: {
  active: string;
  onPick: (id: string) => void;
  onBack: () => void;
}) {
  const index = EXPLORE_PANELS.findIndex((p) => p.id === active);
  const prev = index > 0 ? EXPLORE_PANELS[index - 1] : null;
  const next = index >= 0 && index < EXPLORE_PANELS.length - 1 ? EXPLORE_PANELS[index + 1] : null;

  return (
    <nav aria-label="More topics" className="mt-6 flex flex-col gap-2.5 sm:flex-row">
      {prev ? (
        <button
          type="button"
          onClick={() => onPick(prev.id)}
          className="group flex flex-1 flex-col rounded-2xl border border-ink/10 bg-sheet/70 px-4 py-3 text-left transition-colors hover:border-ink/30"
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/55">Previous</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-ink">
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-x-0.5">
              ←
            </span>
            {prev.label}
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={onBack}
          className="group flex flex-1 flex-col rounded-2xl border border-ink/10 bg-sheet/70 px-4 py-3 text-left transition-colors hover:border-ink/30"
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/55">Back</span>
          <span className="mt-0.5 flex items-center gap-1.5 text-[13px] font-medium text-ink">
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:-translate-x-0.5">
              ←
            </span>
            Your results
          </span>
        </button>
      )}
      {next && (
        <button
          type="button"
          onClick={() => onPick(next.id)}
          className="group flex flex-1 flex-col rounded-2xl border border-ink/10 bg-sheet/70 px-4 py-3 text-right transition-colors hover:border-ink/30"
        >
          <span className="font-mono text-[9px] uppercase tracking-[0.18em] text-ink/55">Next</span>
          <span className="mt-0.5 flex items-center justify-end gap-1.5 text-[13px] font-medium text-ink">
            {next.label}
            <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
              →
            </span>
          </span>
        </button>
      )}
    </nav>
  );
}
