"use client";

// Life cycle — the buyer and the house, aging together, drawn as two clocks.
// Plain-language first: a short story, then one simple chart that shows your income
// rising-then-stopping against the house's costs only ever climbing, with the two
// markers that matter — when the mortgage ends, and when your pay does.

import { useMemo } from "react";
import { formatMoney } from "@/lib/format";
import { computeLifeCycle, LifeCycleInput } from "@/lib/life-cycle";
import { LifeArcIcon, HouseAgeIcon } from "@/components/icons";

interface Props {
  country: { currency: string };
  age: number;
  annualSalary: number;
  homeValue: number;
  downPayment: number;
  effectiveRatePct: number;
  termYears: number;
  propertyTaxPct: number;
  insurancePct: number;
  maintenancePct: number;
  appreciationPct: number;
}

export function LifeCycleView(p: Props) {
  const fmt = (n: number) => formatMoney(n, p.country.currency);

  const input: LifeCycleInput = useMemo(
    () => ({
      age: p.age,
      retireAge: 65,
      annualSalary: p.annualSalary,
      salaryGrowthPct: 2.5,
      homeValue: p.homeValue,
      downPayment: p.downPayment,
      annualRatePct: p.effectiveRatePct,
      termYears: p.termYears,
      propertyTaxPct: p.propertyTaxPct,
      insurancePct: p.insurancePct,
      maintenancePct: p.maintenancePct,
      appreciationPct: p.appreciationPct,
    }),
    [p]
  );
  const r = useMemo(() => computeLifeCycle(input), [input]);

  return (
    <div className="space-y-4">
      {/* Plain story first — the point in words before any chart. */}
      <div className="space-y-2">
        {r.story.map((line, i) => (
          <p key={i} className="flex gap-2 text-sm text-paper/80 leading-relaxed">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
            {line}
          </p>
        ))}
      </div>

      {/* The two-clocks chart */}
      <TwoClocks r={r} fmt={fmt} />

      {/* The one danger, called out if present */}
      {r.mortgageEndsAfterRetirement && (
        <div className="rounded-xl border border-amber-400/30 bg-amber-400/[0.06] p-3.5">
          <p className="text-sm text-paper/85 leading-relaxed">
            <span className="font-semibold text-amber-200">The pinch:</span> your mortgage runs past the
            day your paycheque stops. Starting younger, a bigger down payment, or a shorter term all pull
            the payoff back before retirement.
          </p>
        </div>
      )}

      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-paper/50">
        <Legend swatch="bg-accent" label="Your income (rises, then retires)" icon={LifeArcIcon} />
        <Legend swatch="bg-paper/30" label="Housing cost (only climbs)" icon={HouseAgeIcon} />
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2 w-2 rounded-sm bg-accent/20" />
          The gap = what&apos;s left to live on
        </span>
      </div>
    </div>
  );
}

function Legend({
  swatch,
  label,
  icon: Icon,
}: {
  swatch: string;
  label: string;
  icon: (p: { className?: string }) => JSX.Element;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Icon className="h-3.5 w-3.5 text-paper/60" />
      <span className={`inline-block h-2 w-2 rounded-sm ${swatch}`} />
      {label}
    </span>
  );
}

function TwoClocks({
  r,
  fmt,
}: {
  r: ReturnType<typeof computeLifeCycle>;
  fmt: (n: number) => string;
}) {
  const years = r.years;
  if (years.length === 0) return null;
  // Sample so the x-axis doesn't crowd on a phone.
  const W = 320;
  const H = 150;
  const padB = 22;
  const padL = 6;
  const padR = 6;
  const a0 = years[0].age;
  const aN = years[years.length - 1].age;
  const x = (age: number) => padL + ((age - a0) / (aN - a0)) * (W - padL - padR);

  // ONE shared $/mo scale for both lines — honest: you see your income arc high
  // above your housing cost, the gap between them is what you have left to live on,
  // and the mortgage drop-off is a real step. Separate scales looked like income
  // "dipped" when the two lines merely crossed.
  const maxVal = Math.max(...years.map((y) => Math.max(y.monthlyIncome, y.totalHousing)), 1);
  const yy = (v: number) => H - padB - (v / maxVal) * (H - padB - 8);

  const incomePath = years.map((y, i) => `${i ? "L" : "M"}${x(y.age).toFixed(1)},${yy(y.monthlyIncome).toFixed(1)}`).join(" ");
  const carryPath = years.map((y, i) => `${i ? "L" : "M"}${x(y.age).toFixed(1)},${yy(y.totalHousing).toFixed(1)}`).join(" ");
  // A soft fill under the income line, down to the housing line = "what's left".
  const leftoverArea =
    years.map((y, i) => `${i ? "L" : "M"}${x(y.age).toFixed(1)},${yy(y.monthlyIncome).toFixed(1)}`).join(" ") +
    " " +
    years.slice().reverse().map((y) => `L${x(y.age).toFixed(1)},${yy(y.totalHousing).toFixed(1)}`).join(" ") +
    " Z";

  const ticks = [a0, Math.round((a0 + aN) / 2), aN];

  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Your income over a lifetime against the house's yearly cost">
        {/* retirement marker */}
        {r.retireAge >= a0 && r.retireAge <= aN && (
          <g>
            <line x1={x(r.retireAge)} y1={6} x2={x(r.retireAge)} y2={H - padB} stroke="rgba(247,245,240,0.18)" strokeDasharray="3 3" />
            <text x={x(r.retireAge)} y={H - padB + 14} fill="rgba(247,245,240,0.5)" fontSize="8" textAnchor="middle">
              retire {r.retireAge}
            </text>
          </g>
        )}
        {/* mortgage payoff marker */}
        {r.payoffAge != null && r.payoffAge >= a0 && r.payoffAge <= aN && (
          <g>
            <line x1={x(r.payoffAge)} y1={6} x2={x(r.payoffAge)} y2={H - padB} stroke="rgba(62,207,142,0.35)" strokeDasharray="3 3" />
            <text x={x(r.payoffAge)} y={H - padB + 14} fill="rgba(62,207,142,0.7)" fontSize="8" textAnchor="middle">
              paid off {r.payoffAge}
            </text>
          </g>
        )}
        {/* the gap between income and housing = what's left to live on */}
        <path d={leftoverArea} fill="rgba(62,207,142,0.10)" stroke="none" />
        {/* house cost line */}
        <path d={carryPath} fill="none" stroke="rgba(247,245,240,0.35)" strokeWidth="2" />
        {/* income line */}
        <path d={incomePath} fill="none" stroke="#3ecf8e" strokeWidth="2.25" />
        {/* x ticks */}
        {ticks.map((t) => (
          <text key={t} x={x(t)} y={H - 4} fill="rgba(247,245,240,0.4)" fontSize="8" textAnchor="middle">
            age {t}
          </text>
        ))}
      </svg>
      <div className="mt-1 flex items-center justify-between text-[11px] text-paper/55">
        <span>Worst year: age {r.peakBurdenAge} — housing eats ~{Math.round(r.peakBurdenPct)}% of income</span>
      </div>
    </div>
  );
}
