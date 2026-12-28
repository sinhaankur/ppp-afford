"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";
import { Country } from "@/lib/countries";
import { AffordResult, affordabilityScore, TIERS, tierFor } from "@/lib/affordability";
import { rankWorld } from "@/lib/rank";
import { formatMoney, formatIntlDollars } from "@/lib/format";
import { PppResult } from "@/lib/ppp";
import { levelFor } from "@/lib/levels";
import { useCountUp } from "@/lib/use-count-up";
import { ScoreRing } from "@/components/score-ring";
import { cn } from "@/lib/utils";

const ease = [0.16, 1, 0.3, 1] as const;

function Stat({
  label,
  amount,
  currency,
  valueText,
  sub,
  delay,
  emphasis,
}: {
  label: string;
  amount?: number; // if given, counts up and formats as money
  currency?: string;
  valueText?: string; // plain text value (e.g. "25 years")
  sub?: string;
  delay: number;
  emphasis?: boolean;
}) {
  const counted = useCountUp(amount ?? 0);
  const display =
    amount != null && currency != null ? formatMoney(counted, currency) : valueText ?? "—";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease }}
      className={cn(
        "rounded-2xl border p-4 transition-colors duration-200 sm:p-5",
        emphasis
          ? "border-gold/70 bg-gold/[0.12]"
          : "border-ink/10 bg-sheet/85 hover:border-ink/25"
      )}
    >
      <div className="font-mono text-[10px] uppercase leading-snug tracking-[0.16em] text-ink/60">
        {label}
      </div>
      <div className="mt-2.5 font-display text-[1.55rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink tabular-nums sm:text-[1.9rem]">
        {display}
      </div>
      {sub && <div className="mt-2 text-[11px] leading-relaxed text-ink/65">{sub}</div>}
    </motion.div>
  );
}

export function ResultPanel({
  result,
  country,
  annualSalary,
  ppp,
  actions,
}: {
  result: AffordResult;
  country: Country;
  annualSalary: number;
  ppp: PppResult | null;
  actions?: ReactNode;
}) {
  const { score, grade } = affordabilityScore(result, country, annualSalary);
  const level = levelFor(score);
  const tier = tierFor(result.maxHomePrice, annualSalary);
  const factor = ppp?.factor ?? country.pppFallback;
  const intlDollars = factor > 0 ? annualSalary / factor : annualSalary;
  const { betterThan, total } = rankWorld(intlDollars, country.code);
  const tierIndex = TIERS.findIndex((t) => t.key === tier.key);
  const typicalHome = Math.max(1, country.priceToIncome * annualSalary);
  const reachPct = annualSalary > 0 ? Math.round((result.maxHomePrice / typicalHome) * 100) : 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* The verdict — a scorecard dealt face up. */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
        className="rounded-[24px] bg-felt p-6 text-paper shadow-[0_24px_50px_-24px_rgba(4,20,15,0.9)] ring-1 ring-white/10 sm:p-8"
      >
        <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-8">
          <ScoreRing score={score} grade={grade} size={140} />
          <div className="min-w-0">
            <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-gold">
              Your verdict
            </div>
            <h2 className="mt-2 font-display text-[2rem] font-semibold leading-[1.02] tracking-[-0.025em] sm:text-[2.5rem]">
              Level {level.level} — <em className="italic text-gold">{level.word}</em>
            </h2>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-paper/80">
              Housing in <span className="font-medium text-paper">{country.name}</span> is{" "}
              <span className="font-medium text-paper">{level.verdict}</span> on this salary. In
              purchasing-power terms your income is worth{" "}
              <span className="font-medium text-paper">{formatIntlDollars(intlDollars)}</span> — ahead
              of {betterThan} of the other {total - 1} countries.
            </p>
          </div>
        </div>
        {ppp && (
          <div className="mt-5 border-t border-paper/10 pt-3 font-mono text-[10px] uppercase tracking-[0.16em] text-paper/50">
            PPP {factor.toFixed(2)} {country.currency}/intl$ ·{" "}
            {ppp.live ? `live from World Bank (${ppp.year})` : "bundled World Bank fallback"}
          </div>
        )}
      </motion.section>

      {/* The four numbers that matter. */}
      <div className="grid grid-cols-1 gap-3 xs:grid-cols-2 sm:gap-4">
        <Stat
          label="Home you could buy"
          amount={result.maxHomePrice}
          currency={country.currency}
          sub={`${formatMoney(result.maxLoan, country.currency)} loan + your down payment`}
          delay={0.08}
          emphasis
        />
        <Stat
          label="Comfortable rent / month"
          amount={result.comfortableMonthlyRent}
          currency={country.currency}
          sub={`up to ${formatMoney(result.stretchMonthlyRent, country.currency)} if you stretch`}
          delay={0.12}
        />
        <Stat
          label="Max housing payment / month"
          amount={result.maxMonthlyHousingPayment}
          currency={country.currency}
          sub={`the ${result.bindingRatio === "front" ? "28%" : "36%"} rule is your ceiling`}
          delay={0.16}
        />
        <Stat
          label="Mortgage term"
          valueText={`${result.mortgageTermYears} years`}
          sub="set by your age vs. retirement"
          delay={0.2}
        />
      </div>

      {/* Tier ladder as deed cards. */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.24, ease }}
        className="rounded-2xl border border-ink/10 bg-sheet/85 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-1">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.2em] text-ink/60">
              Your home tier
            </div>
            <h3 className="mt-1.5 font-display text-[1.55rem] font-semibold leading-none tracking-[-0.02em] text-ink">
              You unlocked <span className="text-accent">{tier.label}</span>
            </h3>
          </div>
          <p className="text-[11px] leading-relaxed text-ink/60">
            Unlocked by how many years of salary your home is worth.
          </p>
        </div>

        <ol className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {TIERS.map((t, i) => {
            const unlocked = i <= tierIndex;
            const current = i === tierIndex;
            return (
              <li
                key={t.key}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "relative flex flex-col rounded-xl border p-3 transition-colors duration-200",
                  current
                    ? "border-felt bg-felt text-paper shadow-[0_14px_26px_-16px_rgba(11,42,33,0.95)]"
                    : unlocked
                    ? "border-gold/60 bg-gold/[0.12] text-ink"
                    : "border-dashed border-ink/15 text-ink/55"
                )}
              >
                <span
                  className={cn(
                    "font-mono text-[9px] uppercase tracking-[0.14em]",
                    current ? "text-gold" : unlocked ? "text-gold-deep" : "text-ink/45"
                  )}
                >
                  {current ? "You are here" : unlocked ? "Unlocked" : `${t.minPriceMultiple}× salary`}
                </span>
                <span className="mt-1 font-display text-[1.05rem] font-semibold leading-tight tracking-[-0.01em]">
                  {t.label}
                </span>
                <span
                  className={cn(
                    "mt-1 text-[11px] leading-snug",
                    current ? "text-paper/70" : unlocked ? "text-ink/65" : "text-ink/50"
                  )}
                >
                  {t.blurb}
                </span>
                {unlocked && !current && (
                  <span
                    aria-hidden="true"
                    className="absolute right-2.5 top-2.5 text-gold-deep"
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                )}
              </li>
            );
          })}
        </ol>

        <p className="mt-4 text-[13px] leading-relaxed text-ink/75">
          Your affordable home is{" "}
          <span className="font-medium text-ink tabular-nums">{reachPct}%</span> of a typical{" "}
          {country.name} home ({formatMoney(typicalHome, country.currency)}).
        </p>
      </motion.section>

      {actions}

      <HowBanksMakeMoney result={result} country={country} />
    </div>
  );
}

// The teaching panel — "understand the market + how banks make money + the rat race".
function HowBanksMakeMoney({ result, country }: { result: AffordResult; country: Country }) {
  // Illustrate interest paid over the life of the loan: total paid − principal.
  const n = result.mortgageTermYears * 12;
  const r = country.avgMortgageRate / 100 / 12;
  const principal = result.maxLoan;
  const monthly =
    r === 0 ? principal / n : (principal * r) / (1 - Math.pow(1 + r, -n));
  const totalPaid = monthly * n;
  const interestPaid = Math.max(0, totalPaid - principal);
  const interestPct = principal > 0 ? (interestPaid / principal) * 100 : 0;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.3, ease }}
    >
      <details
        open
        className="group rounded-2xl border border-dashed border-ink/25 bg-transparent p-5 transition-colors open:bg-sheet/60 sm:p-6"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 [&::-webkit-details-marker]:hidden">
          <span>
            <span className="block font-mono text-[10px] uppercase tracking-[0.2em] text-accent">
              The fine print
            </span>
            <span className="mt-1.5 block font-display text-[1.45rem] font-semibold leading-none tracking-[-0.02em] text-ink">
              How the game is rigged
            </span>
          </span>
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-ink/15 text-ink/65 transition-transform duration-200 ease-house group-open:rotate-45"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75">
              <path d="M12 5v14M5 12h14" strokeLinecap="round" />
            </svg>
          </span>
        </summary>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink/85">
          <p>
            On the{" "}
            <span className="font-medium text-ink">
              {formatMoney(principal, country.currency)}
            </span>{" "}
            loan above, at {country.avgMortgageRate}% over {result.mortgageTermYears} years, you don&apos;t
            just pay back what you borrowed. You pay back{" "}
            <span className="font-medium text-ink">
              {formatMoney(totalPaid, country.currency)}
            </span>
            . The extra —{" "}
            <span className="font-semibold text-accent">
              {formatMoney(interestPaid, country.currency)}
            </span>{" "}
            ({interestPct.toFixed(0)}% on top) — is <em>interest</em>. That is the bank&apos;s revenue.
          </p>
          <ul className="space-y-2 text-ink/80">
            <li>
              <span className="text-accent">•</span> <b>Spread.</b> Banks borrow money cheaply (from
              savers&apos; deposits and the central bank) and lend it to you dearer. The gap is their margin.
            </li>
            <li>
              <span className="text-accent">•</span> <b>Front-loaded interest.</b> Early payments are
              almost all interest, barely any principal — so if you move or refinance in 5–7 years (most
              people do), the bank already banked most of its profit and you own almost none of the house.
            </li>
            <li>
              <span className="text-accent">•</span> <b>The 28/36 rule isn&apos;t for you.</b> It caps
              your payment at what a lender judges <em>safe to lend against</em> — it protects their
              loan, not your lifestyle. You can &quot;qualify&quot; for a payment that still leaves you squeezed.
            </li>
            <li>
              <span className="text-accent">•</span> <b>Prices float up to meet credit.</b> When rates
              drop or terms stretch, buyers can &quot;afford&quot; bigger loans — so sellers raise prices
              to absorb it. Cheaper borrowing rarely means cheaper homes; it means a bigger mortgage.
            </li>
          </ul>
          <p className="text-ink/70">
            That&apos;s the rat race: wages are measured against homes that price themselves against how
            much you&apos;re allowed to borrow. The lever that actually moves your freedom is the one the
            score rewards — a bigger down payment and a shorter term, so less of your life is paid out as
            someone else&apos;s interest.
          </p>
        </div>
      </details>
    </motion.div>
  );
}
