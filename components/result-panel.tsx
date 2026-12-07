"use client";

import { motion } from "framer-motion";
import { Country } from "@/lib/countries";
import {
  AffordResult,
  affordabilityScore,
  TIERS,
  tierFor,
} from "@/lib/affordability";
import { rankWorld } from "@/lib/rank";
import { formatMoney, formatIntlDollars } from "@/lib/format";
import { PppResult } from "@/lib/ppp";
import { useCountUp } from "@/lib/use-count-up";

const ease = [0.16, 1, 0.3, 1] as const;

// A short, game-like "level" word for the score, so the number has a feeling.
function levelFor(score: number): string {
  if (score >= 90) return "Level 6 · Untouchable";
  if (score >= 80) return "Level 5 · Comfortable";
  if (score >= 70) return "Level 4 · Steady";
  if (score >= 55) return "Level 3 · Climbing";
  if (score >= 40) return "Level 2 · Squeezed";
  return "Level 1 · Priced out";
}

function Stat({
  label,
  amount,
  currency,
  valueText,
  sub,
  delay,
}: {
  label: string;
  amount?: number; // if given, counts up and formats as money
  currency?: string;
  valueText?: string; // plain text value (e.g. "25 years")
  sub?: string;
  delay: number;
}) {
  const counted = useCountUp(amount ?? 0);
  const display =
    amount != null && currency != null ? formatMoney(counted, currency) : valueText ?? "—";
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay, ease }}
      className="rounded-2xl bg-white/70 border border-black/10 p-5 hover:border-accent/30 transition-colors duration-150"
    >
      <div className="text-xs uppercase tracking-wider text-ink/55">{label}</div>
      <div className="mt-1 text-2xl font-semibold text-ink tabular-nums">{display}</div>
      {sub && <div className="mt-1 text-xs text-ink/55">{sub}</div>}
    </motion.div>
  );
}

export function ResultPanel({
  result,
  country,
  annualSalary,
  ppp,
}: {
  result: AffordResult;
  country: Country;
  annualSalary: number;
  ppp: PppResult | null;
}) {
  const { score, grade } = affordabilityScore(result, country, annualSalary);
  const tier = tierFor(result.maxHomePrice, annualSalary);
  const factor = ppp?.factor ?? country.pppFallback;
  const intlDollars = factor > 0 ? annualSalary / factor : annualSalary;
  const { betterThan, total } = rankWorld(intlDollars, country.code);
  const tierIndex = TIERS.findIndex((t) => t.key === tier.key);

  return (
    <div className="space-y-6">
      {/* Score ring + grade */}
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease }}
        className="flex items-center gap-6 rounded-2xl bg-white/70 border border-black/10 p-6"
      >
        <ScoreRing score={score} grade={grade} />
        <div className="min-w-0">
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            {levelFor(score)}
          </div>
          <div className="mt-1 text-lg font-medium text-ink">
            Housing in <span className="text-accent">{country.name}</span> is{" "}
            {score >= 70 ? "well within reach" : score >= 45 ? "a stretch but doable" : "a hard climb"}{" "}
            on this salary.
          </div>
          <div className="mt-2 text-sm text-ink/55">
            In PPP terms your salary is worth{" "}
            <span className="text-ink">{formatIntlDollars(intlDollars)}</span> of real buying power.
          </div>
        </div>
      </motion.div>

      {/* The numbers */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Stat
          label="Comfortable rent / month"
          amount={result.comfortableMonthlyRent}
          currency={country.currency}
          sub={`up to ${formatMoney(result.stretchMonthlyRent, country.currency)} if you stretch`}
          delay={0.05}
        />
        <Stat
          label="Home you could buy"
          amount={result.maxHomePrice}
          currency={country.currency}
          sub={`${formatMoney(result.maxLoan, country.currency)} loan + your down payment`}
          delay={0.1}
        />
        <Stat
          label="Max housing payment / month"
          amount={result.maxMonthlyHousingPayment}
          currency={country.currency}
          sub={`the ${result.bindingRatio === "front" ? "28%" : "36%"} rule is your ceiling`}
          delay={0.15}
        />
        <Stat
          label="Mortgage term"
          valueText={`${result.mortgageTermYears} years`}
          sub="set by your age vs. retirement"
          delay={0.2}
        />
      </div>

      {/* Tier ladder */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.25, ease }}
        className="rounded-2xl bg-white/70 border border-black/10 p-6"
      >
        <div className="flex items-baseline justify-between">
          <div className="text-xs uppercase tracking-wider text-ink/55">You unlocked</div>
          <div className="text-xs text-ink/55">
            better off than {betterThan} of {total - 1} countries
          </div>
        </div>
        <div className="mt-4 flex items-end gap-2">
          {TIERS.map((t, i) => {
            const unlocked = i <= tierIndex;
            const current = i === tierIndex;
            return (
              <div key={t.key} className="flex-1 text-center">
                <div
                  className="mx-auto rounded-md transition-all duration-500"
                  style={{
                    height: `${18 + i * 12}px`,
                    background: current
                      ? "#2a9d6f"
                      : unlocked
                      ? "rgba(62,207,142,0.45)"
                      : "rgba(43,43,43,0.08)",
                  }}
                />
                <div
                  className={`mt-2 text-[10px] leading-tight ${
                    current ? "font-semibold text-[#1f7a56]" : "text-ink/55"
                  }`}
                >
                  {t.label}
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-sm text-ink">
          <span className="text-accent font-semibold">{tier.label}.</span> {tier.blurb}
        </div>
      </motion.div>

      {ppp && (
        <div className="text-[11px] text-ink/55">
          PPP factor: {factor.toFixed(2)} {country.currency}/intl$ ·{" "}
          {ppp.live ? `live from World Bank (${ppp.year})` : "bundled fallback (World Bank, recent)"}
        </div>
      )}

      <HowBanksMakeMoney result={result} country={country} />
    </div>
  );
}

function ScoreRing({ score, grade }: { score: number; grade: string }) {
  const r = 42;
  const c = 2 * Math.PI * r;
  const dash = (score / 100) * c;
  return (
    <div className="relative h-28 w-28 shrink-0">
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(43,43,43,0.1)" strokeWidth="8" />
        <motion.circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke="#3ECF8E"
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - dash }}
          transition={{ duration: 1, ease }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-2xl font-bold text-ink tabular-nums">
          {Math.round(useCountUp(score))}
        </span>
        <span className="text-xs text-accent font-semibold">{grade}</span>
      </div>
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
    <motion.details
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, delay: 0.3, ease }}
      className="group rounded-2xl bg-white/70 border border-black/10 p-6 open:bg-white/70"
    >
      <summary className="cursor-pointer list-none text-sm font-medium text-ink">
        <span className="text-accent">How the game is rigged</span> — where the money actually
        goes ↓
      </summary>
      <div className="mt-4 space-y-4 text-sm leading-relaxed text-ink/85">
        <p>
          On the{" "}
          <span className="text-ink font-medium">
            {formatMoney(principal, country.currency)}
          </span>{" "}
          loan above, at {country.avgMortgageRate}% over {result.mortgageTermYears} years, you don&apos;t
          just pay back what you borrowed. You pay back{" "}
          <span className="text-ink font-medium">
            {formatMoney(totalPaid, country.currency)}
          </span>
          . The extra —{" "}
          <span className="text-accent font-semibold">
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
    </motion.details>
  );
}
