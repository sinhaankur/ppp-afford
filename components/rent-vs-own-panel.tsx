"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Country } from "@/lib/countries";
import { AffordResult } from "@/lib/affordability";
import { formatMoney } from "@/lib/format";
import { useCountUp } from "@/lib/use-count-up";
import {
  computeRentVsOwn,
  computeSqueeze,
  RentVsOwnResult,
} from "@/lib/rent-vs-own";
import {
  computeCostPressures,
  CRIME_LABELS,
  CrimeLevel,
} from "@/lib/cost-pressures";
import {
  COST_ICONS,
  CompareIcon,
  HomeIcon,
  KeyIcon,
  CrimeIcon,
  CoinsIcon,
  TrendUpIcon,
  ScalesIcon,
} from "./icons";

const ease = [0.16, 1, 0.3, 1] as const;

/** A labelled range slider with a live value chip. */
function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  display,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (v: number) => void;
  display: string;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-paper/90">{label}</span>
        <span className="font-mono text-xs text-accent tabular-nums">{display}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[#3ECF8E]"
      />
    </label>
  );
}

function Money({ amount, currency }: { amount: number; currency: string }) {
  const c = useCountUp(amount, 700);
  return <span className="tabular-nums">{formatMoney(c, currency)}</span>;
}

export function RentVsOwnPanel({
  result,
  country,
  annualSalary,
  annualRatePct,
  downPayment,
}: {
  result: AffordResult;
  country: Country;
  annualSalary: number;
  annualRatePct: number;
  downPayment: number;
}) {
  const cur = country.currency;
  const sym = country.symbol;

  // Sensible defaults that the user can drag.
  const [currentRent, setCurrentRent] = useState(
    Math.round(result.comfortableMonthlyRent)
  );
  const [rentGrowth, setRentGrowth] = useState(3);
  // The home you actually WANT — starts just above what you can carry, to make the
  // squeeze visible immediately. Driven by the local price-to-income norm.
  const [desiredPrice, setDesiredPrice] = useState(
    Math.round(country.priceToIncome * annualSalary)
  );
  const [stayYears, setStayYears] = useState(7);
  const [appreciation, setAppreciation] = useState(3);
  const [crimeLevel, setCrimeLevel] = useState<CrimeLevel>(2);

  // Cost assumptions (editable via the sliders below, start indicative).
  const taxPct = 1.0;
  const insurancePct = 0.4;
  const maintenancePct = 1.0;

  // The squeeze: what you can carry vs. the home you want.
  const squeeze = useMemo(
    () =>
      computeSqueeze({
        maxHomePrice: result.maxHomePrice,
        desiredHomePrice: desiredPrice,
        annualSalary,
        annualRatePct,
        termYears: result.mortgageTermYears,
        downPayment,
      }),
    [result.maxHomePrice, desiredPrice, annualSalary, annualRatePct, result.mortgageTermYears, downPayment]
  );

  // We model the home you'd realistically BUY = the one you can carry (honest).
  const modeledHome = Math.min(desiredPrice, result.maxHomePrice) || result.maxHomePrice;

  const rvo = useMemo<RentVsOwnResult>(
    () =>
      computeRentVsOwn({
        currentMonthlyRent: currentRent,
        annualRentGrowthPct: rentGrowth,
        homePrice: modeledHome,
        downPayment,
        annualRatePct,
        termYears: result.mortgageTermYears,
        propertyTaxPct: taxPct,
        insurancePct,
        maintenancePct,
        annualAppreciationPct: appreciation,
        investmentReturnPct: 5,
        horizonYears: Math.max(stayYears, 30),
        buyCostPct: country.transferTaxPct ?? 2,
        sellCostPct: (country.commissionPct ?? 4) + 1,
      }),
    [currentRent, rentGrowth, modeledHome, downPayment, annualRatePct, result.mortgageTermYears, appreciation, stayYears, country.transferTaxPct, country.commissionPct]
  );

  const pressures = useMemo(
    () =>
      computeCostPressures({
        homeValue: modeledHome,
        crimeLevel,
        baseInsurancePct: insurancePct,
        propertyTaxPct: taxPct,
        maintenancePct,
        monthlyHoa: 0,
        monthlyUtilities: 150,
        years: Math.max(stayYears, 10),
        annualAppreciationPct: appreciation,
        insuranceInflationPct: 6, // premiums climb faster than value — the sticky part
      }),
    [modeledHome, crimeLevel, stayYears, appreciation]
  );

  const verdictText =
    rvo.verdict === "own"
      ? "Owning wins over your horizon."
      : rvo.verdict === "rent"
      ? "Renting stays cheaper over your horizon."
      : "It's close — a coin-flip over your horizon.";

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
      className="mt-10 rounded-2xl border border-white/10 bg-white/[0.03] p-6 md:p-8"
    >
      <header className="mb-6 flex items-start gap-3">
        <span className="mt-0.5 text-accent">
          <CompareIcon size={22} />
        </span>
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
            Now vs. later
          </div>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight text-paper">
            What you pay now vs. what you&apos;d pay owning
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/70">
            Renting is one clean number. Owning is a mortgage <em>plus</em> taxes, insurance,
            upkeep and the costs you can&apos;t negotiate. Drag the sliders — it&apos;s all live.
          </p>
        </div>
      </header>

      {/* The two columns: NOW (rent) vs FUTURE (own) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {/* NOW */}
        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-paper">
            <HomeIcon size={18} className="text-paper/60" />
            Now — renting
          </div>
          <div className="mt-3 text-3xl font-semibold text-paper">
            <Money amount={rvo.monthlyRentNow} currency={cur} />
            <span className="text-base font-normal text-muted"> /mo</span>
          </div>
          <div className="mt-1 text-xs text-muted">One payment. Rises ~{rentGrowth}%/yr.</div>
        </div>

        {/* FUTURE */}
        <div className="rounded-2xl border border-accent/30 bg-accent/[0.06] p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-paper">
            <KeyIcon size={18} className="text-accent" />
            Later — owning
          </div>
          <div className="mt-3 text-3xl font-semibold text-paper">
            <Money amount={rvo.monthlyOwnNow} currency={cur} />
            <span className="text-base font-normal text-muted"> /mo</span>
          </div>
          <div className="mt-2 space-y-1 text-xs text-paper/70">
            <CostRow label="Mortgage (P&I)" amount={rvo.ownBreakdown.principalInterest} currency={cur} />
            <CostRow label="Property tax" amount={rvo.ownBreakdown.propertyTax} currency={cur} />
            <CostRow label="Insurance" amount={rvo.ownBreakdown.insurance} currency={cur} />
            <CostRow label="Maintenance" amount={rvo.ownBreakdown.maintenance} currency={cur} />
          </div>
        </div>
      </div>

      {/* Gap + break-even verdict */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-5 py-4">
        <div className="text-sm text-paper/80">
          Owning costs{" "}
          <span className={rvo.monthlyGap >= 0 ? "text-paper font-semibold" : "text-accent font-semibold"}>
            {formatMoney(Math.abs(rvo.monthlyGap), cur)}/mo {rvo.monthlyGap >= 0 ? "more" : "less"}
          </span>{" "}
          up front than renting.
        </div>
        <div className="flex items-center gap-2 text-sm">
          <TrendUpIcon size={16} className="text-accent" />
          {rvo.breakEvenYear ? (
            <span className="text-paper">
              Break-even: <span className="font-semibold text-accent">year {rvo.breakEvenYear}</span>
            </span>
          ) : (
            <span className="text-paper/70">Never breaks even in 30 years</span>
          )}
        </div>
      </div>

      {/* The break-even chart */}
      <BreakEvenChart rvo={rvo} currency={cur} stayYears={stayYears} verdictText={verdictText} />

      {/* Sliders */}
      <div className="mt-6 grid grid-cols-1 gap-x-8 gap-y-5 sm:grid-cols-2">
        <Slider
          label="Your rent now"
          value={currentRent}
          min={0}
          max={Math.max(5000, Math.round(result.comfortableMonthlyRent * 2.5))}
          step={50}
          onChange={setCurrentRent}
          display={`${sym}${currentRent.toLocaleString()}`}
        />
        <Slider
          label="Rent rises per year"
          value={rentGrowth}
          min={0}
          max={10}
          step={0.5}
          onChange={setRentGrowth}
          display={`${rentGrowth}%`}
        />
        <Slider
          label="Years before you'd move"
          value={stayYears}
          min={2}
          max={30}
          onChange={setStayYears}
          display={`${stayYears} yr`}
        />
        <Slider
          label="Home price growth"
          value={appreciation}
          min={0}
          max={10}
          step={0.5}
          onChange={setAppreciation}
          display={`${appreciation}%/yr`}
        />
      </div>

      {/* THE SQUEEZE */}
      <Squeeze
        squeeze={squeeze}
        desiredPrice={desiredPrice}
        setDesiredPrice={setDesiredPrice}
        maxHomePrice={result.maxHomePrice}
        country={country}
        annualSalary={annualSalary}
      />

      {/* COST PRESSURES: crime → insurance, tax mismatch */}
      <CostPressures
        pressures={pressures}
        crimeLevel={crimeLevel}
        setCrimeLevel={setCrimeLevel}
        currency={cur}
        stayYears={Math.max(stayYears, 10)}
      />

      <p className="mt-6 text-[11px] leading-relaxed text-muted">
        Method: rent-vs-own counts the down payment, buying/selling frictions, all
        ongoing costs, and the equity you&apos;d recover at a sale — like the NYT rent-vs-buy
        model. Insurance, tax and maintenance rates are indicative and editable. This is an
        educational estimate, not financial advice.
      </p>
    </motion.section>
  );
}

function CostRow({ label, amount, currency }: { label: string; amount: number; currency: string }) {
  return (
    <div className="flex items-center justify-between">
      <span>{label}</span>
      <span className="tabular-nums text-paper/85">{formatMoney(amount, currency)}</span>
    </div>
  );
}

// ---- Break-even chart (inline SVG) -----------------------------------------

function BreakEvenChart({
  rvo,
  currency,
  stayYears,
  verdictText,
}: {
  rvo: RentVsOwnResult;
  currency: string;
  stayYears: number;
  verdictText: string;
}) {
  const w = 640;
  const h = 220;
  const pad = { l: 16, r: 16, t: 16, b: 28 };
  const series = rvo.series;
  const maxY = Math.max(
    1,
    ...series.map((p) => Math.max(p.cumulativeRent, p.cumulativeOwn))
  );
  const minY = Math.min(0, ...series.map((p) => p.cumulativeOwn));
  const spanY = maxY - minY || 1;
  const n = series.length;

  const x = (i: number) => pad.l + (i / (n - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - (v - minY) / spanY) * (h - pad.t - pad.b);

  const path = (key: "cumulativeRent" | "cumulativeOwn") =>
    series.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p[key]).toFixed(1)}`).join(" ");

  const beX = rvo.breakEvenYear ? x(rvo.breakEvenYear - 1) : null;
  const stayX = x(Math.min(stayYears, n) - 1);

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
      <div className="mb-2 flex flex-wrap items-center gap-4 text-xs">
        <span className="flex items-center gap-1.5 text-paper/80">
          <span className="inline-block h-2 w-3 rounded-sm bg-paper/50" /> Renting (cumulative)
        </span>
        <span className="flex items-center gap-1.5 text-paper/80">
          <span className="inline-block h-2 w-3 rounded-sm bg-accent" /> Owning (true cost)
        </span>
        <span className="ml-auto font-medium text-accent">{verdictText}</span>
      </div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img" aria-label="Cumulative cost of renting vs owning over time">
        {/* zero line */}
        <line x1={pad.l} x2={w - pad.r} y1={y(0)} y2={y(0)} stroke="rgba(255,255,255,0.12)" strokeWidth="1" />
        {/* stay-horizon marker */}
        <line x1={stayX} x2={stayX} y1={pad.t} y2={h - pad.b} stroke="rgba(255,255,255,0.18)" strokeWidth="1" strokeDasharray="3 3" />
        <text x={stayX} y={h - 10} fill="rgba(255,255,255,0.55)" fontSize="10" textAnchor="middle">
          you move · yr {stayYears}
        </text>
        {/* break-even marker */}
        {beX !== null && (
          <>
            <line x1={beX} x2={beX} y1={pad.t} y2={h - pad.b} stroke="#3ECF8E" strokeWidth="1" strokeOpacity="0.5" />
            <circle cx={beX} cy={y(series[rvo.breakEvenYear! - 1].cumulativeOwn)} r="4" fill="#3ECF8E" />
          </>
        )}
        <motion.path
          d={path("cumulativeRent")}
          fill="none"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="2"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease }}
        />
        <motion.path
          d={path("cumulativeOwn")}
          fill="none"
          stroke="#3ECF8E"
          strokeWidth="2.5"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, delay: 0.15, ease }}
        />
      </svg>
      <div className="mt-1 px-1 text-[11px] text-muted">
        Over {series.length} years, renting totals{" "}
        <span className="text-paper/80">{formatMoney(rvo.horizonRentTotal, currency)}</span> and owning&apos;s
        true cost is{" "}
        <span className="text-accent">{formatMoney(rvo.horizonOwnTrueCost, currency)}</span> (after the
        equity you&apos;d get back selling).
      </div>
    </div>
  );
}

// ---- The squeeze -----------------------------------------------------------

function Squeeze({
  squeeze,
  desiredPrice,
  setDesiredPrice,
  maxHomePrice,
  country,
  annualSalary,
}: {
  squeeze: ReturnType<typeof computeSqueeze>;
  desiredPrice: number;
  setDesiredPrice: (v: number) => void;
  maxHomePrice: number;
  country: Country;
  annualSalary: number;
}) {
  const cur = country.currency;
  const sym = country.symbol;
  // Bar widths: affordable vs desired, scaled to the larger.
  const scale = Math.max(maxHomePrice, desiredPrice, 1);
  const affPct = (maxHomePrice / scale) * 100;
  const wantPct = (desiredPrice / scale) * 100;

  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-center gap-2 text-sm font-medium text-paper">
        <CoinsIcon size={18} className="text-accent" />
        The squeeze — the home you want vs. the home you can carry
      </div>

      <div className="mt-5 space-y-3">
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>What your salary can carry (28/36 rule)</span>
            <span className="text-paper/85">{formatMoney(maxHomePrice, cur)}</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/5">
            <motion.div
              className="h-full rounded-full bg-accent"
              initial={{ width: 0 }}
              animate={{ width: `${affPct}%` }}
              transition={{ duration: 0.7, ease }}
            />
          </div>
        </div>
        <div>
          <div className="mb-1 flex justify-between text-xs text-muted">
            <span>The home you actually want</span>
            <span className="text-paper/85">{formatMoney(desiredPrice, cur)}</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-white/5">
            <motion.div
              className={`h-full rounded-full ${squeeze.reachable ? "bg-accent/70" : "bg-rose-400/70"}`}
              initial={{ width: 0 }}
              animate={{ width: `${wantPct}%` }}
              transition={{ duration: 0.7, ease }}
            />
          </div>
        </div>
      </div>

      <Slider
        label="Drag the home you want"
        value={desiredPrice}
        min={Math.round(maxHomePrice * 0.4)}
        max={Math.round(Math.max(maxHomePrice, country.priceToIncome * annualSalary) * 2)}
        step={5000}
        onChange={setDesiredPrice}
        display={`${sym}${Math.round(desiredPrice).toLocaleString()}`}
      />

      <div
        className={`mt-4 rounded-xl border p-4 text-sm leading-relaxed ${
          squeeze.reachable
            ? "border-accent/30 bg-accent/[0.06] text-paper/85"
            : "border-rose-400/20 bg-rose-400/[0.05] text-paper/85"
        }`}
      >
        <p>{squeeze.message}</p>
        {!squeeze.reachable && (
          <ul className="mt-3 space-y-1.5 text-paper/80">
            <li>
              <span className="text-rose-300">•</span> Out of reach by{" "}
              <b>{formatMoney(squeeze.gap, cur)}</b> — about{" "}
              <b>{squeeze.gapAsSalaryYears.toFixed(1)} years</b> of your gross salary.
            </li>
            <li>
              <span className="text-rose-300">•</span> To close it with cash: about{" "}
              <b>{formatMoney(squeeze.extraDownNeeded, cur)}</b> more saved down.
            </li>
            <li>
              <span className="text-rose-300">•</span> To close it with income: roughly{" "}
              <b>{formatMoney(squeeze.extraSalaryNeeded, cur)}/yr</b> more salary.
            </li>
            <li className="pt-1 text-paper/65">
              The market isn&apos;t falling to meet you — so the gap closes from your side, or not at
              all. That&apos;s the honest reason renting can be the rational choice, not the fallback.
            </li>
          </ul>
        )}
      </div>
    </div>
  );
}

// ---- Cost pressures: crime → insurance, tax mismatch -----------------------

function CostPressures({
  pressures,
  crimeLevel,
  setCrimeLevel,
  currency,
  stayYears,
}: {
  pressures: ReturnType<typeof computeCostPressures>;
  crimeLevel: CrimeLevel;
  setCrimeLevel: (v: CrimeLevel) => void;
  currency: string;
  stayYears: number;
}) {
  const [openKey, setOpenKey] = useState<string | null>("insurance");

  const riseFactor =
    pressures.insuranceYear1 > 0
      ? pressures.insuranceYearN / pressures.insuranceYear1
      : 1;

  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="flex items-center gap-2 text-sm font-medium text-paper">
        <ScalesIcon size={18} className="text-accent" />
        The costs you don&apos;t control — and why they keep rising
      </div>

      {/* Crime slider → insurance */}
      <div className="mt-5 rounded-xl border border-white/10 bg-white/[0.02] p-4">
        <div className="mb-1 flex items-center justify-between">
          <span className="flex items-center gap-2 text-sm text-paper/90">
            <CrimeIcon size={18} className="text-paper/60" />
            Crime in the area
          </span>
          <span className="font-mono text-xs text-accent">{CRIME_LABELS[crimeLevel]}</span>
        </div>
        <input
          type="range"
          min={0}
          max={4}
          step={1}
          value={crimeLevel}
          onChange={(e) => setCrimeLevel(Number(e.target.value) as CrimeLevel)}
          className="w-full accent-[#3ECF8E]"
        />
        <p className="mt-2 text-xs leading-relaxed text-paper/65">
          More crime → more theft and vandalism claims → the insurer prices that in. Watch the
          insurance line move. The tax line doesn&apos;t — it never measured your safety.
        </p>
      </div>

      {/* The lines */}
      <div className="mt-4 space-y-2">
        {pressures.lines.map((line) => {
          const Icon = COST_ICONS[line.key] ?? ScalesIcon;
          const open = openKey === line.key;
          if (line.annual <= 0 && line.key === "hoa") return null;
          return (
            <div key={line.key} className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]">
              <button
                onClick={() => setOpenKey(open ? null : line.key)}
                className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-white/[0.03]"
              >
                <Icon size={18} className="shrink-0 text-paper/60" />
                <span className="flex-1 text-sm text-paper/90">{line.label}</span>
                {line.rising && (
                  <span className="flex items-center gap-1 text-[10px] font-medium uppercase tracking-wide text-accent">
                    <TrendUpIcon size={13} /> rises
                  </span>
                )}
                <span className="font-mono text-sm tabular-nums text-paper">
                  {formatMoney(line.annual, currency)}
                  <span className="text-muted">/yr</span>
                </span>
              </button>
              {open && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="border-t border-white/10 px-4 py-3 text-xs leading-relaxed text-paper/70"
                >
                  {line.why}
                </motion.div>
              )}
            </div>
          );
        })}
      </div>

      {/* Totals + the mismatch */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm">
        <span className="text-paper/80">Beyond the mortgage, you&apos;re out</span>
        <span className="font-semibold text-paper">
          {formatMoney(pressures.totalMonthly, currency)}/mo
          <span className="font-normal text-muted"> ({formatMoney(pressures.totalAnnual, currency)}/yr)</span>
        </span>
      </div>

      <div className="mt-3 rounded-xl border border-accent/25 bg-accent/[0.05] px-4 py-3 text-xs leading-relaxed text-paper/85">
        <div className="mb-1 flex items-center gap-1.5 font-medium text-accent">
          <TrendUpIcon size={14} /> In {stayYears} years, these climb ~{((riseFactor - 1) * 100).toFixed(0)}%
        </div>
        {pressures.taxMismatchNote}
      </div>
    </div>
  );
}
