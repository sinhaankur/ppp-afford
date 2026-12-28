"use client";

import { motion } from "framer-motion";
import { StayVsMove } from "@/lib/relocation";
import { formatMoney } from "@/lib/format";

const ease = [0.16, 1, 0.3, 1] as const;

// Which column "wins" each row, so the better number can be quietly marked. For
// most rows a bigger number is better (more home, lower payment is the exception).
type RowKind = "money-more" | "money-less" | "years-less";

function years(n: number): string {
  if (!isFinite(n)) return "—";
  if (n <= 0) return "now";
  return `${n.toFixed(1)} yrs`;
}

/**
 * Stay vs. Move — the two-column answer to "buy where I am, or move then buy?".
 * Each side is priced in its own currency, at its own lender rate. The winning
 * cell in each row gets a soft gold underline so the comparison reads at a glance.
 */
export function StayVsMovePanel({ cmp }: { cmp: StayVsMove }) {
  const { stay, move } = cmp;

  const rows: { label: string; stay: string; move: string; kind: RowKind; raw: [number, number] }[] = [
    {
      label: "Home you could buy",
      stay: formatMoney(stay.result.maxHomePrice, stay.country.currency),
      move: formatMoney(move.result.maxHomePrice, move.country.currency),
      kind: "money-more",
      raw: [stay.result.maxHomePrice, move.result.maxHomePrice],
    },
    {
      label: "Monthly payment ceiling",
      stay: formatMoney(stay.result.maxMonthlyHousingPayment, stay.country.currency),
      move: formatMoney(move.result.maxMonthlyHousingPayment, move.country.currency),
      kind: "money-less",
      raw: [stay.result.maxMonthlyHousingPayment, move.result.maxMonthlyHousingPayment],
    },
    {
      label: "Years to save a 20% deposit",
      stay: years(stay.yearsToDeposit),
      move: years(move.yearsToDeposit),
      kind: "years-less",
      raw: [stay.yearsToDeposit, move.yearsToDeposit],
    },
    {
      label: "Interest paid over the loan",
      stay: formatMoney(stay.lifetimeInterest, stay.country.currency),
      move: formatMoney(move.lifetimeInterest, move.country.currency),
      kind: "money-less",
      raw: [stay.lifetimeInterest, move.lifetimeInterest],
    },
  ];

  // Returns -1 if STAY wins the row, 1 if MOVE wins, 0 if too close / equal.
  function winner(kind: RowKind, [s, m]: [number, number]): -1 | 0 | 1 {
    if (!isFinite(s) || !isFinite(m)) return 0;
    const better = kind === "money-more" ? (a: number, b: number) => a > b : (a: number, b: number) => a < b;
    // 3% dead-band so near-ties aren't falsely flagged.
    const ref = Math.max(Math.abs(s), Math.abs(m), 1);
    if (Math.abs(s - m) / ref < 0.03) return 0;
    return better(s, m) ? -1 : 1;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease }}
      className="overflow-hidden rounded-2xl border border-ink/10 bg-sheet/85"
    >
      <div className="border-b border-ink/10 px-5 py-4">
        <h3 className="font-display text-[1.15rem] font-semibold leading-none tracking-[-0.02em] text-ink">
          Stay vs. move
        </h3>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/65">
          Buying where you live now, against buying after the move — each priced in its own
          currency, at its own typical mortgage rate. Same salary, carried across at PPP.
        </p>
      </div>

      {/* Column heads */}
      <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] items-end gap-2 border-b border-ink/10 px-5 py-3">
        <span />
        <ColHead tag="Stay" name={stay.country.name} tone="felt" />
        <ColHead tag="Move" name={move.country.name} tone="accent" />
      </div>

      <div className="divide-y divide-ink/[0.07]">
        {rows.map((r) => {
          const w = winner(r.kind, r.raw);
          return (
            <div
              key={r.label}
              className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_minmax(0,1fr)] items-baseline gap-2 px-5 py-3"
            >
              <span className="text-[12px] leading-tight text-ink/70">{r.label}</span>
              <Cell value={r.stay} won={w === -1} />
              <Cell value={r.move} won={w === 1} />
            </div>
          );
        })}
      </div>

      <div className="border-t border-ink/10 bg-felt px-5 py-3.5 text-[13px] font-medium text-paper">
        {cmp.headline}
      </div>
    </motion.section>
  );
}

function ColHead({ tag, name, tone }: { tag: string; name: string; tone: "felt" | "accent" }) {
  return (
    <div className="text-right sm:text-left">
      <span
        className={`font-mono text-[9px] uppercase tracking-[0.18em] ${
          tone === "accent" ? "text-accent" : "text-felt"
        }`}
      >
        {tag}
      </span>
      <div className="mt-0.5 truncate text-[13px] font-semibold text-ink">{name}</div>
    </div>
  );
}

function Cell({ value, won }: { value: string; won: boolean }) {
  return (
    <span className="text-right text-[15px] font-semibold tabular-nums text-ink sm:text-left">
      <span
        className={
          won ? "bg-gradient-to-b from-transparent to-gold/35 box-decoration-clone px-0.5" : undefined
        }
      >
        {value}
      </span>
    </span>
  );
}
