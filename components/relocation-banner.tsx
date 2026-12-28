"use client";

import { motion } from "framer-motion";
import { Country } from "@/lib/countries";
import { RelocationResult, verdictHeadline } from "@/lib/relocation";
import { formatMoney, formatIntlDollars } from "@/lib/format";

const ease = [0.16, 1, 0.3, 1] as const;

// The chip colour carries the easier / tighter signal; the heading stays in the
// house accent throughout.
const CHIP: Record<RelocationResult["verdict"], { label: string; cls: string }> = {
  easier: { label: "Easier", cls: "bg-felt text-paper" },
  similar: { label: "About the same", cls: "bg-ink/70 text-paper" },
  tighter: { label: "Tighter", cls: "bg-accent text-sheet" },
};

/**
 * The relocation verdict — the first thing someone moving sees. It answers the
 * PPP question (what your salary feels like there) and the settling question
 * (is owning a home there harder or easier) in one honest card.
 */
export function RelocationBanner({
  home,
  dest,
  reloc,
  homeSalary,
  homeLive,
  destLive,
  stay = false,
}: {
  home: Country;
  dest: Country;
  reloc: RelocationResult;
  homeSalary: number;
  homeLive: boolean;
  destLive: boolean;
  /** True when the reader is buying where they already live. */
  stay?: boolean;
}) {
  // Buying where you are: nothing to compare, so show the one number that matters.
  if (stay || reloc.sameCountry) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
        className="overflow-hidden rounded-2xl border border-ink/10 bg-sheet/85"
      >
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-ink/10 bg-felt px-5 py-3 text-paper">
          <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold">
            Buying where you live
          </span>
          <span className="text-sm font-medium">{home.name}</span>
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
              Years of salary per typical home
            </div>
            <div className="mt-1 font-display text-[1.9rem] font-semibold leading-none tabular-nums text-ink">
              {reloc.homePriceToIncome.toFixed(1)}×
            </div>
            <div className="mt-2 text-xs leading-relaxed text-ink/65">
              A typical home costs about {reloc.homePriceToIncome.toFixed(1)} years of the average
              local salary. That ratio is the squeeze you&apos;re already living inside.
            </div>
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
              Your salary in international dollars
            </div>
            <div className="mt-1 font-display text-[1.9rem] font-semibold leading-none tabular-nums text-ink">
              {formatIntlDollars(reloc.intlDollars)}
            </div>
            <div className="mt-2 text-xs leading-relaxed text-ink/65">
              {formatMoney(homeSalary, home.currency)} at purchasing-power parity — the yardstick
              every other country gets measured against on the next page.
            </div>
          </div>
        </div>
        {!homeLive && (
          <div className="border-t border-ink/10 px-5 py-3 text-[11px] text-ink/55">
            Using the bundled World Bank figure for {home.name} (the live feed had no current
            value).
          </div>
        )}
      </motion.div>
    );
  }

  const chip = CHIP[reloc.verdict];
  const squeeze = Math.round(Math.abs(reloc.squeezeDeltaPct));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease }}
      className="overflow-hidden rounded-2xl border border-ink/10 bg-sheet/85"
    >
      {/* Journey line */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 border-b border-ink/10 bg-felt px-5 py-3 text-paper">
        <span className="text-sm font-medium">{home.name}</span>
        <ArrowIcon />
        <span className="text-sm font-medium">{dest.name}</span>
        <span className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-semibold ${chip.cls}`}>
          {chip.label}
        </span>
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-2">
        {/* PPP: equivalent salary */}
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
            Your salary, felt in {dest.name}
          </div>
          <div className="mt-1 font-display text-[1.9rem] font-semibold leading-none tabular-nums text-ink">
            {formatMoney(reloc.equivalentDestSalary, dest.currency)}
          </div>
          <div className="mt-2 text-xs leading-relaxed text-ink/65">
            {formatMoney(homeSalary, home.currency)} buys the same life as{" "}
            {formatIntlDollars(reloc.intlDollars)} of goods. This is purchasing-power parity, not
            an exchange rate.
          </div>
        </div>

        {/* Settling: price-to-income squeeze */}
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/55">
            Years of salary per typical home
          </div>
          <div className="mt-1 flex items-baseline gap-2 font-display text-[1.9rem] font-semibold leading-none tabular-nums text-ink">
            {reloc.destPriceToIncome.toFixed(1)}×
            <span className="font-sans text-[13px] font-normal text-ink/55">
              vs {reloc.homePriceToIncome.toFixed(1)}× at home
            </span>
          </div>
          <div className="mt-2 text-xs leading-relaxed text-ink/65">
            {reloc.verdict === "similar"
              ? "A typical home costs about the same slice of a local life in each place."
              : `A typical home there costs ${squeeze}% ${
                  reloc.verdict === "tighter" ? "more" : "less"
                } of a local salary than at home.`}
          </div>
        </div>
      </div>

      <div className="border-t border-ink/10 bg-paper/60 px-5 py-3 text-sm text-ink/85">
        {verdictHeadline(reloc.verdict, dest.name)}
      </div>

      {(!homeLive || !destLive) && (
        <div className="px-5 py-3 text-[11px] text-ink/55">
          Using bundled World Bank figures for{" "}
          {[!homeLive && home.name, !destLive && dest.name].filter(Boolean).join(" and ")} (the live
          feed had no current value).
        </div>
      )}
    </motion.div>
  );
}

function ArrowIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
      className="text-gold"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
