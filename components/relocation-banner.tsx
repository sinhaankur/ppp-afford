"use client";

import { motion } from "framer-motion";
import { Country } from "@/lib/countries";
import { RelocationResult, verdictHeadline } from "@/lib/relocation";
import { formatMoney, formatIntlDollars } from "@/lib/format";

const ease = [0.16, 1, 0.3, 1] as const;

// The verdict's visual tone. Terracotta accent for the heading throughout (house
// accent); the chip colour carries the easier / similar / tighter signal.
const CHIP: Record<RelocationResult["verdict"], { label: string; cls: string }> = {
  easier: { label: "Easier", cls: "bg-[#2a9d6f] text-white" },
  similar: { label: "About the same", cls: "bg-ink/70 text-white" },
  tighter: { label: "Tighter", cls: "bg-accent text-white" },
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
}: {
  home: Country;
  dest: Country;
  reloc: RelocationResult;
  homeSalary: number;
  homeLive: boolean;
  destLive: boolean;
}) {
  // Same country selected on both sides — nothing to compare, say so plainly.
  if (reloc.sameCountry) {
    return (
      <div className="rounded-2xl border border-black/10 bg-white/70 p-5 text-sm text-ink/70">
        Pick a different destination under <span className="font-medium text-ink">Moving to</span>{" "}
        to see how your money travels. Right now you&apos;re comparing {home.name} with itself.
      </div>
    );
  }

  const chip = CHIP[reloc.verdict];
  const squeeze = Math.round(Math.abs(reloc.squeezeDeltaPct));

  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease }}
      className="overflow-hidden rounded-2xl border border-black/10 bg-white/70"
    >
      {/* Journey line */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-black/10 px-5 py-3 text-sm">
        <span className="font-medium text-ink">{home.name}</span>
        <ArrowIcon />
        <span className="font-medium text-ink">{dest.name}</span>
        <span className={`ml-auto rounded-full px-2.5 py-1 text-[11px] font-semibold ${chip.cls}`}>
          {chip.label}
        </span>
      </div>

      <div className="grid gap-5 p-5 sm:grid-cols-2">
        {/* PPP: equivalent salary */}
        <div>
          <div className="text-xs uppercase tracking-wider text-ink/55">
            Your salary, felt in {dest.name}
          </div>
          <div className="mt-1 text-2xl font-semibold text-ink tabular-nums">
            {formatMoney(reloc.equivalentDestSalary, dest.currency)}
          </div>
          <div className="mt-1 text-xs leading-relaxed text-ink/55">
            Your {formatMoney(homeSalary, home.currency)} has the same real buying power as{" "}
            {formatIntlDollars(reloc.intlDollars)} of goods. This is PPP, not an exchange rate — it&apos;s
            what the same basket actually costs there.
          </div>
        </div>

        {/* Settling: price-to-income squeeze */}
        <div>
          <div className="text-xs uppercase tracking-wider text-ink/55">
            Years of salary per typical home
          </div>
          <div className="mt-1 flex items-baseline gap-2 text-2xl font-semibold text-ink tabular-nums">
            {reloc.destPriceToIncome.toFixed(1)}×
            <span className="text-sm font-normal text-ink/55">
              vs {reloc.homePriceToIncome.toFixed(1)}× at home
            </span>
          </div>
          <div className="mt-1 text-xs leading-relaxed text-ink/55">
            {reloc.verdict === "similar"
              ? "A typical home costs about the same slice of a local life in each place."
              : `A typical home there costs ${squeeze}% ${
                  reloc.verdict === "tighter" ? "more" : "less"
                } of a local salary than at home.`}
          </div>
        </div>
      </div>

      <div className="border-t border-black/10 bg-white/40 px-5 py-3 text-sm text-ink/85">
        {verdictHeadline(reloc.verdict, dest.name)}
      </div>

      {(!homeLive || !destLive) && (
        <div className="px-5 pb-3 text-[11px] text-ink/50">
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
      className="text-accent"
    >
      <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
