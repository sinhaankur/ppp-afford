"use client";

// "How the bank makes money" — the companion to the machine panel.
//
// The machine shows where YOUR money goes. This shows how the BANK earns on the gap
// between what it pays and what it charges, and how lending creates most money in the
// first place.
//
// Layout: one always-on primary idea (the spread, cut by scissors), then the six
// concepts chosen through a curved wheel. On laptop the wheel sits left and the active
// section's rich content fills a pane on the right (the "circle of ideas" layout); on
// phones the wheel is a compact arc above the content. Crafted, editorial, calm.

import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatMoney } from "@/lib/format";
import { useCountUp } from "@/lib/use-count-up";
import { BankIcon, CoinsIcon, TrendUpIcon, ScalesIcon, BoltIcon, CivicIcon, CityHallIcon, UserIcon } from "@/components/icons";
import { CurvedWheel, WheelItem } from "@/components/curved-wheel";
import { ScissorsCut } from "@/components/scissors-cut";
import { FinePrintContract } from "@/components/fine-print-contract";
import { Country, churnDefaults } from "@/lib/countries";
import {
  computeSpread,
  computeMoneyCreation,
  computeAmortization,
  computePassthrough,
  computeRateChain,
  computeRateShock,
  computeEdgeCases,
} from "@/lib/bank-economics";

const ease = [0.16, 1, 0.3, 1] as const;

export function BankEconomicsPanel({
  country,
  loan,
  loanRatePct,
  termYears,
  inflationPct = 2.5,
}: {
  country: Country;
  loan: number; // the mortgage principal in play (local currency)
  loanRatePct: number; // the borrower's rate
  termYears: number;
  inflationPct?: number;
}) {
  const cur = country.currency;
  const d = churnDefaults(country);
  const fmt = (n: number) => formatMoney(n, cur);

  // Interactive controls — the two knobs a reader can turn to feel the spread move.
  const [depositRate, setDepositRate] = useState(() =>
    Math.max(0, +(d.policyRate - 1.5).toFixed(1))
  );
  const [reserveRatio, setReserveRatio] = useState(10);
  const [shockRate, setShockRate] = useState(loanRatePct);

  const spread = useMemo(
    () =>
      computeSpread({
        depositRatePct: depositRate,
        loanRatePct,
        policyRatePct: d.policyRate,
        bookSize: loan,
      }),
    [depositRate, loanRatePct, d.policyRate, loan]
  );

  const money = useMemo(
    () => computeMoneyCreation({ initialDeposit: 1000, reserveRatioPct: reserveRatio }),
    [reserveRatio]
  );

  const amort = useMemo(
    () => computeAmortization({ loan, annualRatePct: loanRatePct, termYears }),
    [loan, loanRatePct, termYears]
  );

  const passthrough = useMemo(
    () => computePassthrough({ policyRatePct: d.policyRate }),
    [d.policyRate]
  );

  const rateChain = useMemo(
    () => computeRateChain({ policyRatePct: d.policyRate, loanRatePct }),
    [d.policyRate, loanRatePct]
  );

  const edges = useMemo(
    () =>
      computeEdgeCases({
        depositRatePct: depositRate,
        loanRatePct,
        policyRatePct: d.policyRate,
        inflationPct,
        reserveRatioPct: reserveRatio,
      }),
    [depositRate, loanRatePct, d.policyRate, inflationPct, reserveRatio]
  );
  const activeEdges = edges.filter((e) => e.active);

  const profit = useCountUp(spread.annualProfitOnBook, 900);

  // Bright editorial palette (one accent per idea), drawn from the reference boards.
  const [activeId, setActiveId] = useState("spread");

  const sections = [
    {
      id: "spread",
      icon: ScalesIcon,
      color: "#e4572e", // coral
      title: "The spread — borrow cheap, lend dear",
      kicker: "01",
      sub: "The gap between the two rates IS the profit",
      badge: `${spread.grossSpreadPct}%`,
      content: (
        <SpreadDetail
          spread={spread}
          depositRate={depositRate}
          loanRatePct={loanRatePct}
          fmt={fmt}
        />
      ),
    },
    {
      id: "who",
      icon: CityHallIcon,
      color: "#2a9d8f", // teal
      title: "Who sets your rate — and why",
      kicker: "02",
      sub: "A chain of deciders, not one person — and why 2→5% is a big deal",
      badge: `${rateChain.loanRatePct}%`,
      content: (
        <RateChainDetail
          chain={rateChain}
          loan={loan}
          termYears={termYears}
          loanRatePct={loanRatePct}
          shockRate={shockRate}
          setShockRate={setShockRate}
          fmt={fmt}
        />
      ),
    },
    {
      id: "passthrough",
      icon: CivicIcon,
      color: "#4e79c7", // sky
      title: "The policy rate sets the floor",
      kicker: "03",
      sub: "Every rate is built on the central bank's, with a margin each side",
      badge: `${passthrough.policyRatePct}%`,
      content: <PassthroughDetail p={passthrough} country={country} lenderNote={d.lenderNote} />,
    },
    {
      id: "money",
      icon: CoinsIcon,
      color: "#e9a93c", // butter / gold
      title: "A loan creates new money",
      kicker: "04",
      sub: "Lending doesn't move savings — it writes new deposits into existence",
      badge: `${money.moneyMultiplier}×`,
      content: (
        <MoneyCreationDetail
          money={money}
          reserveRatio={reserveRatio}
          setReserveRatio={setReserveRatio}
          fmt={fmt}
        />
      ),
    },
    {
      id: "compound",
      icon: TrendUpIcon,
      color: "#9b5de5", // violet
      title: "Compounding — why 6% costs far more than 6%",
      kicker: "05",
      sub: "How little of an early payment is yours, and how it flips over time",
      badge: `${amort.interestAsMultipleOfLoan.toFixed(2)}×`,
      content: <CompoundDetail amort={amort} loanRatePct={loanRatePct} fmt={fmt} />,
    },
    {
      id: "hold",
      icon: BankIcon,
      color: "#2a9d8f",
      title: "Why holding longest wins",
      kicker: "06",
      sub: "Every trade re-charges fees; time is the one thing the machine can't tax twice",
      badge: "time",
      content: (
        <HoldDetail
          amort={amort}
          commissionPct={d.commissionPct}
          transferTaxPct={d.transferTaxPct}
        />
      ),
    },
    {
      id: "edges",
      icon: BoltIcon,
      color: "#c0392b",
      title: "Edge cases — where the tidy story bends",
      kicker: "07",
      sub: `${activeEdges.length} apply to your numbers right now`,
      badge: `${activeEdges.length}/${edges.length}`,
      content: <EdgeDetail edges={edges} />,
    },
  ];

  const wheelItems: WheelItem[] = sections.map((s) => ({
    id: s.id,
    label: s.title.split(" — ")[0],
    icon: s.icon,
    color: s.color,
    badge: s.badge,
  }));

  const active = sections.find((s) => s.id === activeId) ?? sections[0];

  // The scissors "cut" of the loan rate — reuses the spread engine's components.
  const cutSegments = spread.components.map((c, i) => ({
    key: c.key,
    label: c.label,
    pct: c.pct,
    color: ["#8a8f9a", "#e9a93c", "#e4572e"][i] ?? "#8a8f9a",
  }));

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.5, ease }}
      className="mt-6 overflow-hidden rounded-3xl border border-black/10 bg-[#f4efe6] p-6 text-ink shadow-[0_1px_0_rgba(255,255,255,0.4)_inset] md:p-9"
    >
      <div className="flex items-center gap-3">
        <span className="font-mono text-4xl font-bold leading-none text-ink/10">00</span>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent">
            How the bank makes money
          </div>
          <h2 className="mt-1.5 font-display text-[1.75rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink sm:text-[2rem]">
            It isn&apos;t the house — it&apos;s the gap between two rates
          </h2>
        </div>
      </div>

      {/* PRIMARY idea, always visible: the rate, cut by scissors + the live margin. */}
      <div className="mt-6 rounded-2xl border border-black/10 bg-white/70 p-5 md:p-7">
        <ScissorsCut
          segments={cutSegments}
          totalLabel={`Your ${loanRatePct}% rate`}
          totalPct={loanRatePct}
        />

        <div className="mt-6 grid gap-4 border-t border-black/10 pt-5 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className="flex items-baseline justify-between text-sm font-medium text-ink/80">
              <span>What the bank pays savers</span>
              <span className="font-mono tabular-nums text-[#2a9d8f]">{depositRate.toFixed(1)}%</span>
            </span>
            <input
              type="range"
              min={0}
              max={Math.max(loanRatePct, d.policyRate)}
              step={0.1}
              value={depositRate}
              onChange={(e) => setDepositRate(Number(e.target.value))}
              className="mt-2 w-full accent-[#2a9d8f] touch-pan-y"
            />
            <span className="mt-1 block text-[11px] text-ink/50">
              Drag it up toward the {loanRatePct}% it charges you — watch the margin vanish.
            </span>
          </label>

          <div className="rounded-xl border border-black/10 bg-[#fbf8f2] px-5 py-3 text-center">
            <div className="text-[11px] font-mono uppercase tracking-wider text-ink/50">
              Earned / yr on {fmt(loan)}
            </div>
            <div className="mt-0.5 text-2xl font-semibold tabular-nums text-[#e4572e]">
              {fmt(profit)}
            </div>
            <div className="text-[11px] text-ink/50">at {spread.netInterestMarginPct}% net margin</div>
          </div>
        </div>
      </div>

      {/* Mobile: a horizontal chip scroller (the arc wheel is a desktop luxury and
          overflows on phones). Desktop: the curved wheel beside the content pane. */}
      <div className="mt-5 lg:hidden">
        <div className="mb-2 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/40">
          Six ways · tap to choose
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 no-scrollbar">
          {wheelItems.map((w) => {
            const on = w.id === activeId;
            const Icon = w.icon;
            return (
              <button
                key={w.id}
                onClick={() => setActiveId(w.id)}
                aria-pressed={on}
                className="flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  borderColor: on ? (w.color ?? "#2b2b2b") : "rgba(0,0,0,0.12)",
                  background: on ? `${w.color ?? "#2b2b2b"}18` : "#fff",
                  color: on ? (w.color ?? "#2b2b2b") : "rgba(43,43,43,0.7)",
                }}
              >
                <Icon className="h-4 w-4" />
                {w.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,230px)_1fr] lg:gap-7">
        <div className="hidden lg:sticky lg:top-6 h-fit rounded-2xl border border-black/10 bg-white/60 p-3 text-ink lg:block lg:py-5">
          <div className="mb-1 px-2 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/40">
            Six ways · spin to choose
          </div>
          <CurvedWheel items={wheelItems} activeId={activeId} onChange={setActiveId} className="min-h-[340px]" />
        </div>

        <div className="min-w-0 rounded-2xl border border-black/10 bg-white/80 p-4 sm:p-5 md:p-7">
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease }}
            >
              <div className="flex items-start gap-3">
                <span className="font-mono text-3xl font-bold leading-none text-ink/12">
                  {active.kicker}
                </span>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold tracking-tight text-ink">{active.title}</h3>
                  <p className="mt-0.5 text-sm text-ink/55">{active.sub}</p>
                </div>
                <span
                  className="ml-auto grid h-10 w-10 shrink-0 place-items-center rounded-2xl"
                  style={{ background: `${active.color}22`, color: active.color }}
                >
                  <active.icon className="h-5 w-5" />
                </span>
              </div>
              <div className="mt-5">{active.content}</div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <p className="mt-6 text-[11px] leading-relaxed text-ink/45">
        Indicative, educational model — not advice. Policy rate {d.policyRate}% ({country.name}),
        inflation {inflationPct}% assumed. Cost-of-funds, risk and margin weights are illustrative;
        money creation uses the simple reserve multiplier (a teaching tool — real lending is capped
        by capital rules and demand). Sources: central-bank policy rates, BIS, standard amortization math.
      </p>
    </motion.section>
  );
}

// ── Section bodies (now rendered inside the light content pane) ──────────────────

function SpreadDetail({
  spread,
  depositRate,
  loanRatePct,
  fmt,
}: {
  spread: ReturnType<typeof computeSpread>;
  depositRate: number;
  loanRatePct: number;
  fmt: (n: number) => string;
}) {
  const total = loanRatePct || 1;
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-ink/75">
        Of the <span className="text-ink font-medium">{loanRatePct}%</span> you pay, only part is
        the bank&apos;s real cost. Here&apos;s where every point of your rate goes:
      </p>
      <div className="flex h-8 w-full overflow-hidden rounded-lg">
        {spread.components.map((c, i) => {
          const w = (c.pct / total) * 100;
          const colors = ["#475569", "#b45309", "#3ECF8E"];
          return (
            <div
              key={c.key}
              title={`${c.label}: ${c.pct}%`}
              className="grid h-full place-items-center text-[10px] font-semibold text-black/70"
              style={{ width: `${w}%`, background: colors[i] }}
            >
              {w > 12 && `${c.pct}%`}
            </div>
          );
        })}
      </div>
      <div className="space-y-1.5">
        {spread.components.map((c, i) => {
          const colors = ["#475569", "#b45309", "#3ECF8E"];
          return (
            <div key={c.key} className="flex gap-2 text-xs">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: colors[i] }} />
              <span className="text-ink/80">
                <span className="font-medium text-ink">{c.label} ({c.pct}%)</span> — {c.note}
              </span>
            </div>
          );
        })}
      </div>
      {spread.inverted && (
        <p className="rounded-lg border border-red-500/30 bg-red-500/[0.08] p-3 text-xs text-red-700">
          You&apos;ve dragged the deposit rate to {depositRate}% — at or above the {loanRatePct}% loan
          rate. No bank survives paying more than it charges; this is the inverted-spread edge case.
        </p>
      )}
      <p className="text-xs text-ink/60">
        Net interest margin here: <span className="font-semibold text-[#1f8f6a]">{spread.netInterestMarginPct}%</span>.
        On a whole mortgage book that thin slice is most of a retail bank&apos;s profit.
      </p>
    </div>
  );
}

function PassthroughDetail({
  p,
  country,
  lenderNote,
}: {
  p: ReturnType<typeof computePassthrough>;
  country: Country;
  lenderNote: string;
}) {
  return (
    <div className="space-y-3">
      <div className="space-y-2">
        {p.ladder.map((rung) => (
          <div key={rung.key} className="rounded-lg border-l-2 border-accent/40 bg-black/[0.03] py-2 pl-3 pr-3">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-medium text-ink">{rung.label}</span>
              <span className="font-mono text-sm tabular-nums text-[#1f8f6a]">{rung.ratePct}%</span>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-ink/65">{rung.note}</p>
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-ink/70">
        The bank keeps <span className="font-semibold text-[#1f8f6a]">{p.bankTakePct}%</span> across both
        sides. Raise the policy rate and the whole ladder lifts — the margin rides along untouched.
      </p>
      <p className="text-xs leading-relaxed text-ink/60">
        <span className="font-medium text-ink/80">Who &quot;the bank&quot; is in {country.name}:</span>{" "}
        {lenderNote}
      </p>
    </div>
  );
}

function RateChainDetail({
  chain,
  loan,
  termYears,
  loanRatePct,
  shockRate,
  setShockRate,
  fmt,
}: {
  chain: ReturnType<typeof computeRateChain>;
  loan: number;
  termYears: number;
  loanRatePct: number;
  shockRate: number;
  setShockRate: (n: number) => void;
  fmt: (n: number) => string;
}) {
  const chainIcons = [CityHallIcon, TrendUpIcon, BankIcon, UserIcon];
  const chainColors = ["#2a9d8f", "#4e79c7", "#e4572e", "#9b5de5"];
  const total = chain.loanRatePct || 1;

  // Rate shock vs a calm-economy 2% baseline, on THEIR loan.
  const BASE = 2;
  const shock = computeRateShock(loan, termYears, shockRate, BASE);

  return (
    <div className="space-y-5">
      <p className="text-sm leading-relaxed text-ink/75">
        Nobody decides your rate in one place. It&apos;s a <span className="font-medium text-ink">chain</span> —
        each hand stacks a slice onto the one before, and only the last is about you. Watch it build to your{" "}
        <span className="font-semibold text-ink">{chain.loanRatePct}%</span>:
      </p>

      {/* The stacked rate ladder: one shared bar that fills as each link adds its slice. */}
      <div className="rounded-2xl border border-black/10 bg-[#fbf8f2] p-4">
        <div className="flex h-9 w-full overflow-hidden rounded-lg ring-1 ring-black/5">
          {chain.links.map((l, i) => {
            const color = chainColors[i] ?? "#2a9d8f";
            const w = (l.addsPct / total) * 100;
            return (
              <div
                key={l.key}
                title={`${l.who}: +${l.addsPct}%`}
                className="grid h-full place-items-center text-[10px] font-bold tabular-nums text-white/95"
                style={{ width: `${w}%`, background: color }}
              >
                {w > 9 && `+${l.addsPct}`}
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex items-center justify-between font-mono text-[10px] tabular-nums text-ink/45">
          <span>0%</span>
          <span className="font-semibold text-ink/70">builds to {chain.loanRatePct}%</span>
        </div>
      </div>

      {/* the decision chain — each link, with its running total */}
      <ol className="space-y-0">
        {chain.links.map((l, i) => {
          const Icon = chainIcons[i] ?? CityHallIcon;
          const color = chainColors[i] ?? "#2a9d8f";
          const last = i === chain.links.length - 1;
          return (
            <li key={l.key} className="relative flex gap-3.5">
              {/* node + connector */}
              <div className="flex flex-col items-center">
                <span
                  className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-inset ring-black/5"
                  style={{ background: `${color}1f`, color }}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {!last && <span className="my-1 w-0.5 flex-1 rounded-full" style={{ minHeight: 20, background: `${color}30` }} />}
              </div>

              <div className={`min-w-0 flex-1 ${last ? "" : "pb-4"}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
                  <span className="text-sm font-semibold text-ink">{l.who}</span>
                  <span className="flex shrink-0 items-baseline gap-1.5 font-mono text-xs tabular-nums">
                    <span className="rounded px-1 py-0.5 font-semibold" style={{ background: `${color}1a`, color }}>
                      +{l.addsPct}%
                    </span>
                    <span className="text-ink/35">→</span>
                    <span className="font-semibold text-ink">{l.cumulativePct}%</span>
                  </span>
                </div>
                <div className="mt-1.5">
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide"
                    style={{
                      background: l.elected ? "#2a9d8f1a" : "#c0392b14",
                      color: l.elected ? "#1f6b61" : "#9a2d22",
                    }}
                  >
                    <span className="h-1 w-1 rounded-full" style={{ background: l.elected ? "#2a9d8f" : "#c0392b" }} />
                    {l.elected ? "you can vote them out" : "unelected"}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/65">{l.basis}</p>
              </div>
            </li>
          );
        })}
      </ol>

      {/* on what basis — the mandate */}
      <p className="rounded-lg border border-[#2a9d8f]/30 bg-[#2a9d8f]/[0.08] p-3 text-xs leading-relaxed text-[#1f6b61]">
        <span className="font-semibold">On what basis?</span> Almost entirely{" "}
        <span className="font-semibold">inflation</span>. The committee&apos;s one legal job is to keep it
        near {chain.inflationTargetPct}%. When prices rise, they raise rates so borrowing hurts and
        spending cools — your payment pain is the lever that brings inflation down. You&apos;re not the
        customer; you&apos;re the tool.
      </p>

      {/* rate shock — why a small % is a big deal, on THEIR loan */}
      <div className="rounded-xl border border-black/10 bg-[#fbf8f2] p-4">
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-ink">Why 2 → 5% is a big deal</span>
          <span className="font-mono text-sm tabular-nums text-[#e4572e]">{shockRate.toFixed(1)}%</span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-ink/60">
          Interest is charged on the <span className="font-medium text-ink/80">whole balance</span>, so a
          couple of points swings the payment far more than the number suggests. Drag the rate on your{" "}
          {fmt(loan)} loan:
        </p>
        <input
          type="range"
          min={1}
          max={12}
          step={0.1}
          value={shockRate}
          onChange={(e) => setShockRate(Number(e.target.value))}
          className="mt-3 w-full accent-[#e4572e] touch-pan-y"
        />
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <ShockStat label="Monthly" value={fmt(shock.monthly)} />
          <ShockStat
            label="Extra / mo vs 2%"
            value={shock.deltaMonthlyVsBase > 0 ? `+${fmt(shock.deltaMonthlyVsBase)}` : fmt(shock.deltaMonthlyVsBase)}
            tone="shock"
          />
          <ShockStat
            label="Extra / yr vs 2%"
            value={shock.deltaYearlyVsBase > 0 ? `+${fmt(shock.deltaYearlyVsBase)}` : fmt(shock.deltaYearlyVsBase)}
            tone="shock"
          />
        </div>
        {shock.deltaMonthlyPct > 0.5 && (
          <p className="mt-2 text-[11px] leading-relaxed text-ink/55">
            That&apos;s a{" "}
            <span className="font-semibold text-[#e4572e]">
              {Math.round(shock.deltaMonthlyPct)}% bigger
            </span>{" "}
            payment than at 2% — on money you already borrowed. A few points on the sticker is a third
            of a household budget in real life.
          </p>
        )}
      </div>
    </div>
  );
}

function ShockStat({ label, value, tone }: { label: string; value: string; tone?: "shock" }) {
  return (
    <div className="rounded-lg border border-black/10 bg-white/70 px-2 py-2">
      <div className="text-[9px] font-mono uppercase tracking-wider text-ink/45">{label}</div>
      <div
        className={`mt-0.5 text-sm font-semibold tabular-nums ${tone === "shock" ? "text-[#e4572e]" : "text-ink"}`}
      >
        {value}
      </div>
    </div>
  );
}

function MoneyCreationDetail({
  money,
  reserveRatio,
  setReserveRatio,
  fmt,
}: {
  money: ReturnType<typeof computeMoneyCreation>;
  reserveRatio: number;
  setReserveRatio: (n: number) => void;
  fmt: (n: number) => string;
}) {
  const maxLoaned = Math.max(...money.rounds.map((r) => r.deposit), 1);
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-ink/75">
        A bank doesn&apos;t lend out a saver&apos;s money — it writes a <span className="text-ink font-medium">new</span>{" "}
        deposit into your account when it makes a loan. That gets spent, redeposited, and lent again.
        One {fmt(1000)} deposit ripples outward:
      </p>

      {/* the cascade */}
      <div className="space-y-1">
        {money.rounds.map((r) => (
          <div key={r.round} className="flex items-center gap-2">
            <span className="w-6 shrink-0 text-right font-mono text-[10px] text-ink/45">{r.round}</span>
            <div className="h-3.5 flex-1 overflow-hidden rounded-full bg-black/5">
              <motion.div
                className="h-full rounded-full bg-accent"
                style={{ opacity: 1 - r.round * 0.08 }}
                initial={{ width: 0 }}
                animate={{ width: `${(r.deposit / maxLoaned) * 100}%` }}
                transition={{ duration: 0.5, delay: r.round * 0.05, ease }}
              />
            </div>
            <span className="w-16 shrink-0 text-right font-mono text-[10px] tabular-nums text-ink/70">
              {fmt(r.deposit)}
            </span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-black/10 bg-[#fbf8f2] p-3 text-center">
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink/45">Money multiplier</div>
          <div className="text-xl font-semibold tabular-nums text-[#1f8f6a]">{money.moneyMultiplier}×</div>
        </div>
        <div>
          <div className="text-[10px] font-mono uppercase tracking-wider text-ink/45">New money from {fmt(1000)}</div>
          <div className="text-xl font-semibold tabular-nums text-ink">{fmt(money.newMoneyCreated)}</div>
        </div>
      </div>

      <label className="block">
        <span className="flex items-baseline justify-between text-xs font-medium text-ink/80">
          <span>Reserve the bank must keep</span>
          <span className="font-mono tabular-nums text-[#1f8f6a]">{reserveRatio}%</span>
        </span>
        <input
          type="range"
          min={1}
          max={30}
          step={1}
          value={reserveRatio}
          onChange={(e) => setReserveRatio(Number(e.target.value))}
          className="mt-2 w-full accent-[#3ECF8E] touch-pan-y"
        />
        <span className="mt-1 block text-[11px] text-ink/45">
          Lower the reserve → more is relent each round → more money created. This is the engine of
          the whole credit economy.
        </span>
      </label>
    </div>
  );
}

function CompoundDetail({
  amort,
  loanRatePct,
  fmt,
}: {
  amort: ReturnType<typeof computeAmortization>;
  loanRatePct: number;
  fmt: (n: number) => string;
}) {
  const maxBar = Math.max(...amort.yearly.map((y) => y.interest + y.principal), 1);
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-ink/75">
        Interest is charged on the balance you still owe, so early on it&apos;s almost all interest and
        barely any of the house. Payment #1 is{" "}
        <span className="font-semibold text-[#b45309]">{amort.firstMonthInterestSharePct}% interest</span>.
        Over {Math.round(amort.yearly.length)} years the {loanRatePct}% rate means you repay the loan{" "}
        <span className="font-semibold text-ink">{(1 + amort.interestAsMultipleOfLoan).toFixed(2)}×</span>.
      </p>

      {/* yearly stacked interest (amber) vs principal (green) */}
      <div className="flex items-end gap-[3px]">
        {amort.yearly.map((y) => {
          const h = ((y.interest + y.principal) / maxBar) * 64;
          const intH = (y.interest / (y.interest + y.principal || 1)) * h;
          return (
            <div
              key={y.year}
              title={`Year ${y.year}: ${fmt(y.interest)} interest / ${fmt(y.principal)} principal`}
              className="flex flex-1 flex-col justify-end"
              style={{ height: 64 }}
            >
              <div className="w-full rounded-t-sm bg-amber-500/80" style={{ height: intH }} />
              <div className="w-full bg-accent" style={{ height: h - intH }} />
            </div>
          );
        })}
      </div>
      <div className="flex gap-4 text-[11px]">
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-amber-500/80" /> interest (the bank)</span>
        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-accent" /> principal (yours)</span>
      </div>

      <div className="grid grid-cols-2 gap-3 rounded-xl border border-black/10 bg-[#fbf8f2] p-3">
        <Stat label="Total interest" value={fmt(amort.totalInterest)} tone="amber" />
        <Stat label="Total repaid" value={fmt(amort.totalPaid)} tone="paper" />
      </div>
    </div>
  );
}

function HoldDetail({
  amort,
  commissionPct,
  transferTaxPct,
}: {
  amort: ReturnType<typeof computeAmortization>;
  commissionPct: number;
  transferTaxPct: number;
}) {
  const perTrade = commissionPct + transferTaxPct;
  // Equity share of payments late vs early — holding past the crossover is where it pays.
  const n = amort.yearly.length;
  const lateYear = amort.yearly[Math.min(n - 1, Math.floor(n * 0.8))];
  const lateEquityShare = lateYear
    ? Math.round((lateYear.principal / (lateYear.interest + lateYear.principal || 1)) * 100)
    : 0;
  return (
    <div className="space-y-3">
      <p className="text-sm leading-relaxed text-ink/75">
        You said it yourself: the game is to <span className="text-ink font-medium">hold the longest</span>.
        Here&apos;s why the math agrees.
      </p>
      <ul className="space-y-2 text-sm text-ink/75">
        <li className="flex gap-2">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>
            <span className="font-medium text-ink">Every trade re-charges fees.</span> Each sale costs
            ~{perTrade}% ({commissionPct}% commission + {transferTaxPct}% transfer tax) on an
            ever-higher price. Hold, and you pay that <span className="text-[#1f8f6a] font-medium">once</span> instead
            of every few years — the one layer time removes entirely.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>
            <span className="font-medium text-ink">Interest is front-loaded.</span> Early payments are
            mostly the bank&apos;s; late payments are mostly yours (~{lateEquityShare}% equity by the
            final stretch). Selling early means you paid the interest-heavy years and skipped the
            equity-heavy ones.
          </span>
        </li>
        <li className="flex gap-2">
          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
          <span>
            <span className="font-medium text-ink">Compounding needs time.</span> Appreciation and
            paid-down principal both compound. The longer you hold, the more of the gain is yours and
            the less the machine takes on the way out.
          </span>
        </li>
      </ul>
      <p className="rounded-lg border border-[#2a9d8f]/30 bg-[#2a9d8f]/[0.08] p-3 text-xs leading-relaxed text-[#1f6b61]">
        The house produces nothing new when it trades — only fees. Holding is how you stop feeding the
        machine and let the one thing it can&apos;t tax twice, time, work for you instead.
      </p>
    </div>
  );
}

function EdgeDetail({ edges }: { edges: ReturnType<typeof computeEdgeCases> }) {
  const sorted = [...edges].sort((a, b) => Number(b.active) - Number(a.active));
  return (
    <div className="space-y-3">
      <FinePrintContract />
      <p className="text-xs leading-relaxed text-ink/70">
        The tidy story — a floor, a spread, a steady payment — bends at the edges. These are the
        clauses written into the small print you sign, each one real and each flagged when it applies
        to <span className="font-medium text-ink">your</span> numbers:
      </p>
      {sorted.map((e) => (
        <div
          key={e.key}
          className={`rounded-xl border p-3 ${
            e.active ? "border-[#e9a93c]/40 bg-[#e9a93c]/[0.1]" : "border-black/10 bg-black/[0.03]"
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${e.active ? "bg-[#e9a93c]" : "bg-black/20"}`}
            />
            <span className="text-sm font-medium text-ink">{e.title}</span>
            {e.active && (
              <span className="ml-auto rounded-full bg-[#e9a93c]/25 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-[#8a5a00]">
                applies now
              </span>
            )}
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-ink/70">{e.body}</p>
        </div>
      ))}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: "amber" | "paper" }) {
  return (
    <div>
      <div className="text-[10px] font-mono uppercase tracking-wider text-ink/45">{label}</div>
      <div
        className={`text-lg font-semibold tabular-nums ${tone === "amber" ? "text-[#b45309]" : "text-ink"}`}
      >
        {value}
      </div>
    </div>
  );
}
