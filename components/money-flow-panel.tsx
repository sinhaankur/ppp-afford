"use client";

// Money flow — the relational hub. YOU in the middle; every claim on the monthly
// payment around you, with the real amount on it, and a link to the section that
// explains it. It answers "who is actually taking my money, and how are these
// things connected?" at a glance, before the deep dives.
//
// Mobile: a clean vertical list of flows (the diagram doesn't read on a phone).
// Desktop: a hub-and-spoke diagram. Both are the same data; only the list is
// interactive, so the diagram stays decorative for screen readers.

import { useMemo } from "react";
import { Country } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { crimeInsuranceMultiplier, CrimeLevel } from "@/lib/cost-pressures";
import { computeMoneyFlow, FlowEntity } from "@/lib/money-flow";
import { AffordResult } from "@/lib/affordability";
import { BankIcon, CityHallIcon, ShieldIcon, UserIcon } from "@/components/icons";

const TONE: Record<
  FlowEntity["tone"],
  { ring: string; text: string; stroke: string; icon: (p: { className?: string }) => JSX.Element }
> = {
  bank: { ring: "border-accent/25", text: "text-accent", stroke: "#BE3A2B", icon: BankIcon },
  tax: { ring: "border-gold/30", text: "text-gold-deep", stroke: "#86621A", icon: CityHallIcon },
  insurer: { ring: "border-felt/25", text: "text-felt", stroke: "#123B2F", icon: ShieldIcon },
  land: { ring: "border-ink/15", text: "text-ink/70", stroke: "#6E6B60", icon: UserIcon },
  you: { ring: "border-gold/45", text: "text-gold-deep", stroke: "#D7A03A", icon: UserIcon },
};

export function MoneyFlowPanel({
  country,
  result,
  annualRatePct,
  downPayment,
  propertyTaxPct,
  insurancePct,
}: {
  country: Country;
  result: AffordResult;
  annualRatePct: number;
  downPayment: number;
  propertyTaxPct: number;
  insurancePct: number;
}) {
  const fmt = (n: number) => formatMoney(n, country.currency);
  const homePrice = result.maxHomePrice;

  const flow = useMemo(
    () =>
      computeMoneyFlow({
        homePrice,
        downPayment,
        annualRatePct,
        termYears: result.mortgageTermYears,
        propertyTaxPct,
        insurancePct,
        crimeMultiplier: crimeInsuranceMultiplier(1 as CrimeLevel),
      }),
    [homePrice, downPayment, annualRatePct, result.mortgageTermYears, propertyTaxPct, insurancePct]
  );

  const jump = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section>
      <header className="border-b border-ink/10 pb-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent">
          How it all connects
        </div>
        <h2 className="mt-1.5 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] text-ink">
          Where your money goes
        </h2>
        <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-ink/70">
          One home payment, split between everyone with a claim on it. In month one, only{" "}
          <span className="font-medium text-accent">{Math.round(flow.keepSharePct)}%</span> of it
          becomes yours — the rest flows out. Pick any part below to see how it works.
        </p>
      </header>

      {/* The hub diagram (desktop) — you keep one slice, everyone else takes the rest. */}
      <FlowDiagram flow={flow} fmt={fmt} />

      {/* The flows as a list (always; the primary read on mobile). */}
      <div className="mt-5 space-y-2">
        {flow.entities.map((e) => {
          const t = TONE[e.tone];
          const Icon = t.icon;
          return (
            <button
              key={e.key}
              type="button"
              onClick={() => jump(e.section)}
              className={`w-full rounded-2xl border ${t.ring} bg-sheet p-3.5 text-left transition-colors duration-150 hover:bg-paper`}
            >
              <div className="flex items-center gap-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-paper ${t.text}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-ink">{e.label}</div>
                  <div className="text-xs text-ink/60">{e.role}</div>
                </div>
                <div className="text-right">
                  <div className={`font-mono text-[13px] font-medium tabular-nums ${t.text}`}>
                    {fmt(e.monthly)}
                    <span className="font-sans text-ink/50">/mo</span>
                  </div>
                  {e.lifetime != null && (
                    <div className="text-[10px] text-ink/50">
                      {fmt(e.lifetime)} over {result.mortgageTermYears}y
                    </div>
                  )}
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink/70">{e.note}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 rounded-2xl bg-felt px-4 py-3 text-paper">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-gold">
          Leaves you every month
        </span>
        <span className="font-mono text-[13px] font-medium tabular-nums">
          {fmt(flow.totalMonthly)}
          <span className="font-sans text-paper/60"> · {fmt(flow.toOthersMonthly)} to someone else</span>
        </span>
      </div>

      <p className="mt-4 text-xs leading-relaxed text-ink/60">
        The land and seller took the price up front — your down payment plus everything the bank
        advanced. From then on, the monthly flow above is the system keeping itself fed.
      </p>
    </section>
  );
}

// A compact hub-and-spoke diagram — hidden on small screens where the list reads
// better. Decorative: aria-hidden, because the buttons above carry the same data.
function FlowDiagram({
  flow,
  fmt,
}: {
  flow: ReturnType<typeof computeMoneyFlow>;
  fmt: (n: number) => string;
}) {
  const W = 660;
  const H = 348;
  const cx = W / 2;
  const cy = H / 2;
  const NODE_W = 198;
  const NODE_H = 70;

  // Bank and insurer on the left, city hall and your own equity on the right —
  // all four claims on the payment, none of them crowding the hub.
  const slots: [number, number][] = [
    [-212, -108],
    [212, -108],
    [-212, 108],
    [212, 108],
  ];

  return (
    <div className="mt-5 hidden md:block">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        aria-hidden="true"
        focusable="false"
      >
        {flow.entities.map((e, i) => {
          const [dx, dy] = slots[i] ?? slots[0];
          const x = cx + dx;
          const y = cy + dy;
          const t = TONE[e.tone];
          return (
            <g key={e.key}>
              {/* dashed link from the hub out to the claim */}
              <line
                x1={cx + dx * 0.28}
                y1={cy + dy * 0.28}
                x2={x}
                y2={y + (dy > 0 ? -NODE_H / 2 : NODE_H / 2)}
                stroke={t.stroke}
                strokeWidth="1.5"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
              />
              <rect
                x={x - NODE_W / 2}
                y={y - NODE_H / 2}
                width={NODE_W}
                height={NODE_H}
                rx="14"
                fill="#FBF6EA"
                stroke={t.stroke}
                strokeOpacity="0.35"
                strokeWidth="1.25"
              />
              <text
                x={x}
                y={y - 14}
                fill="#1F2B24"
                fontSize="13"
                fontWeight="600"
                textAnchor="middle"
              >
                {e.label}
              </text>
              <text x={x} y={y + 2} fill="#6E6B60" fontSize="9.5" textAnchor="middle">
                {e.role}
              </text>
              <text
                x={x}
                y={y + 21}
                fill={t.stroke}
                fontSize="12"
                fontWeight="600"
                textAnchor="middle"
                style={{ fontVariantNumeric: "tabular-nums" }}
              >
                {fmt(e.monthly)}/mo
              </text>
            </g>
          );
        })}

        {/* the hub: one payment */}
        <circle cx={cx} cy={cy} r="58" fill="#123B2F" />
        <circle cx={cx} cy={cy} r="58" fill="none" stroke="#D7A03A" strokeWidth="1" strokeOpacity="0.6" />
        <text
          x={cx}
          y={cy - 4}
          fill="#F2E9D8"
          fontSize="11"
          fontWeight="700"
          letterSpacing="1.4"
          textAnchor="middle"
        >
          ONE PAYMENT
        </text>
        <text
          x={cx}
          y={cy + 15}
          fill="#D7A03A"
          fontSize="12.5"
          fontWeight="600"
          textAnchor="middle"
          style={{ fontVariantNumeric: "tabular-nums" }}
        >
          {fmt(flow.totalMonthly)}/mo
        </text>
      </svg>
    </div>
  );
}
