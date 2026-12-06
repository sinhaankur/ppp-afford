"use client";

// Money flow — the relational hub. YOU in the middle; every entity you pay around
// you, with the real monthly amount on the link, and a tap jumps to the section that
// explains it. It answers "who is actually taking my money, and how are these things
// connected?" at a glance, before the deep-dive sections.
//
// Mobile: a clean vertical list of flows (the radial SVG doesn't read on a phone).
// Desktop: a hub-and-spoke diagram. Both are the same data.

import { useMemo } from "react";
import { Country } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { crimeInsuranceMultiplier, CrimeLevel } from "@/lib/cost-pressures";
import { computeMoneyFlow, FlowEntity } from "@/lib/money-flow";
import { AffordResult } from "@/lib/affordability";
import { BankIcon, CityHallIcon, ShieldIcon, UserIcon } from "@/components/icons";

const TONE: Record<FlowEntity["tone"], { ring: string; text: string; icon: (p: { className?: string }) => JSX.Element }> = {
  bank: { ring: "border-red-400/40", text: "text-red-300", icon: BankIcon },
  tax: { ring: "border-amber-400/40", text: "text-amber-300", icon: CityHallIcon },
  insurer: { ring: "border-sky-400/40", text: "text-sky-300", icon: ShieldIcon },
  land: { ring: "border-violet-400/40", text: "text-violet-300", icon: UserIcon },
  you: { ring: "border-accent/50", text: "text-accent", icon: UserIcon },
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

  const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
        How it all connects
      </div>
      <h2 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight">Where your money goes</h2>
      <p className="mt-1 text-sm text-paper/70 leading-relaxed">
        One home payment, split between everyone with a claim on it. In month one, only{" "}
        <span className="text-accent font-medium">{Math.round(flow.keepSharePct)}%</span> of it becomes
        yours — the rest flows out. Tap any part to see how it works.
      </p>

      {/* The hub diagram (desktop) — YOU centre, entities around. */}
      <FlowDiagram flow={flow} fmt={fmt} onJump={jump} />

      {/* The flows as a list (always; the primary read on mobile). */}
      <div className="mt-5 space-y-2">
        {flow.entities.map((e) => {
          const t = TONE[e.tone];
          const Icon = t.icon;
          return (
            <button
              key={e.key}
              onClick={() => jump(e.section)}
              className={`w-full rounded-xl border ${t.ring} bg-black/20 p-3.5 text-left transition-colors hover:bg-white/[0.04]`}
            >
              <div className="flex items-center gap-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.04] ${t.text}`}>
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-paper">{e.label}</div>
                  <div className="text-xs text-paper/55">{e.role}</div>
                </div>
                <div className="text-right">
                  <div className={`text-sm font-semibold tabular-nums ${t.text}`}>{fmt(e.monthly)}/mo</div>
                  {e.lifetime != null && (
                    <div className="text-[10px] text-paper/45">{fmt(e.lifetime)} over {result.mortgageTermYears}y</div>
                  )}
                </div>
              </div>
              <p className="mt-2 text-xs text-paper/65 leading-relaxed">{e.note}</p>
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-paper/50 leading-relaxed">
        The land and seller took the price up front — your down payment plus everything the bank
        advanced. From then on, the monthly flow above is the system keeping itself fed.
      </p>
    </section>
  );
}

// A compact hub-and-spoke SVG — hidden on small screens where the list reads better.
function FlowDiagram({
  flow,
  fmt,
  onJump,
}: {
  flow: ReturnType<typeof computeMoneyFlow>;
  fmt: (n: number) => string;
  onJump: (id: string) => void;
}) {
  const W = 640;
  const H = 300;
  const cx = W / 2;
  const cy = H / 2;
  const others = flow.entities.filter((e) => e.tone !== "you");
  const positions = [
    { x: cx - 230, y: cy - 90 },
    { x: cx + 230, y: cy - 90 },
    { x: cx - 230, y: cy + 90 },
    { x: cx + 230, y: cy + 90 },
  ];
  const strokeFor: Record<string, string> = {
    bank: "#fca5a5",
    tax: "#fcd34d",
    insurer: "#7dd3fc",
    land: "#c4b5fd",
    you: "#3ecf8e",
  };

  return (
    <div className="mt-5 hidden md:block">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Where your money goes — you at the centre, each entity around you">
        {others.map((e, i) => {
          const p = positions[i] ?? positions[0];
          const col = strokeFor[e.tone];
          return (
            <g key={e.key}>
              <line x1={cx} y1={cy} x2={p.x} y2={p.y} stroke={col} strokeWidth="1.5" strokeOpacity="0.5" strokeDasharray="4 4" />
              {/* amount on the link */}
              <text
                x={(cx + p.x) / 2}
                y={(cy + p.y) / 2 - 6}
                fill={col}
                fontSize="11"
                fontWeight="600"
                textAnchor="middle"
              >
                {fmt(e.monthly)}/mo
              </text>
            </g>
          );
        })}
        {/* YOU hub */}
        <circle cx={cx} cy={cy} r="40" fill="rgba(62,207,142,0.12)" stroke="#3ecf8e" strokeWidth="1.5" />
        <text x={cx} y={cy - 2} fill="#f7f5f0" fontSize="13" fontWeight="700" textAnchor="middle">YOU</text>
        <text x={cx} y={cy + 14} fill="rgba(247,245,240,0.6)" fontSize="9" textAnchor="middle">one payment</text>
        {/* entity nodes */}
        {others.map((e, i) => {
          const p = positions[i] ?? positions[0];
          const col = strokeFor[e.tone];
          return (
            <g key={e.key} style={{ cursor: "pointer" }} onClick={() => onJump(e.section)}>
              <rect x={p.x - 85} y={p.y - 24} width="170" height="48" rx="12" fill="rgba(13,15,20,0.9)" stroke={col} strokeOpacity="0.5" />
              <text x={p.x} y={p.y - 4} fill="#f7f5f0" fontSize="12" fontWeight="600" textAnchor="middle">{e.label}</text>
              <text x={p.x} y={p.y + 12} fill="rgba(247,245,240,0.55)" fontSize="9" textAnchor="middle">{e.role}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
