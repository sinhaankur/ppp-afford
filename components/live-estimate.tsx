"use client";

// The card on the felt: a running score while the form is still being filled in.
// It's the payoff for every slider move — score, level, home, rent, tier — and it
// carries the primary call to action, so the button never scrolls out of reach.

import { Country } from "@/lib/countries";
import { AffordResult, affordabilityScore, tierFor } from "@/lib/affordability";
import { formatMoney } from "@/lib/format";
import { levelFor } from "@/lib/levels";
import { ScoreRing } from "@/components/score-ring";

export function LiveEstimate({
  country,
  result,
  annualSalary,
  ready,
  onSeeResults,
  note,
}: {
  country: Country;
  result: AffordResult;
  annualSalary: number;
  ready: boolean;
  onSeeResults: () => void;
  /** One line under the level, e.g. what the salary converts to on arrival. */
  note?: React.ReactNode;
}) {
  const { score, grade } = affordabilityScore(result, country, annualSalary);
  const level = levelFor(score);
  const tier = tierFor(result.maxHomePrice, annualSalary);
  const typicalHome = Math.max(1, country.priceToIncome * annualSalary);
  const reach = annualSalary > 0 ? Math.min(1, result.maxHomePrice / typicalHome) : 0;

  return (
    <aside className="sticky top-6 hidden lg:block" aria-label="Live estimate">
      <div className="rounded-[24px] bg-felt p-6 text-paper shadow-[0_24px_50px_-24px_rgba(4,20,15,0.9)] ring-1 ring-white/10">
        <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
          <span>Your card so far</span>
          <span className="flex items-center gap-1.5 text-paper/65">
            <span className="relative flex h-1.5 w-1.5">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold opacity-60" />
              <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-gold" />
            </span>
            live
          </span>
        </div>

        <div className="mt-5 flex items-center gap-4">
          <ScoreRing score={score} grade={grade} size={112} animate={false} />
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/55">
              Level {level.level}
            </div>
            <div className="mt-1 font-display text-[1.75rem] font-semibold leading-none text-gold">
              {level.word}
            </div>
            <div className="mt-2 text-[12px] leading-snug text-paper/70">
              Housing here is {level.verdict} on this salary.
            </div>
          </div>
        </div>

        {note && (
          <p className="mt-4 rounded-xl bg-paper/[0.07] px-3 py-2.5 text-[11.5px] leading-relaxed text-paper/75">
            {note}
          </p>
        )}

        <div className="my-5 border-t border-dashed border-paper/20" />

        <dl className="space-y-3.5">
          <div>
            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/55">
              Home you could buy
            </dt>
            <dd className="mt-0.5 font-display text-[1.65rem] font-semibold leading-none tabular-nums text-paper">
              {formatMoney(result.maxHomePrice, country.currency)}
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/55">
              Comfortable rent
            </dt>
            <dd className="text-[15px] font-medium tabular-nums text-paper">
              {formatMoney(result.comfortableMonthlyRent, country.currency)}
              <span className="text-paper/55"> /mo</span>
            </dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="font-mono text-[10px] uppercase tracking-[0.18em] text-paper/55">
              Tier unlocked
            </dt>
            <dd className="text-[15px] font-medium text-gold">{tier.label}</dd>
          </div>
        </dl>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-2 text-[11px] text-paper/65">
            <span>vs a typical local home</span>
            <span className="tabular-nums text-paper">{Math.round(reach * 100)}%</span>
          </div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-paper/15">
            <div
              className="h-full rounded-full bg-gold transition-[width] duration-500 ease-house"
              style={{ width: `${Math.max(2, reach * 100)}%` }}
            />
          </div>
          <div className="mt-1.5 text-[11px] text-paper/55">
            A typical home is {formatMoney(typicalHome, country.currency)}.
          </div>
        </div>

        <button
          type="button"
          onClick={onSeeResults}
          disabled={!ready}
          className="group mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-gold px-5 py-3.5 text-sm font-semibold text-felt shadow-[0_14px_30px_-16px_rgba(215,160,58,0.9)] transition-all duration-200 ease-house hover:-translate-y-0.5 hover:bg-[#e2ae4a] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:translate-y-0"
        >
          See my full result
          <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-x-0.5">
            →
          </span>
        </button>
        {!ready && (
          <p className="mt-2.5 text-center text-[11px] text-paper/60">
            Add a salary to deal the cards.
          </p>
        )}
      </div>
    </aside>
  );
}
