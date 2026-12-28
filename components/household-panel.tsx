"use client";

// Household panel — who actually lives here, and what that does to your reach.
// Single vs dual income, dependents, and the car a family outside a transit core
// can't skip. Shows the before/after on the max home price, in plain words.

import { useMemo } from "react";
import { Country } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { computeAffordability } from "@/lib/affordability";
import { computeHousehold, IncomeMode } from "@/lib/household";
import { HouseholdIcon, RoadIcon, UserIcon } from "@/components/icons";

interface Props {
  country: Country;
  // from the form
  primaryAnnualSalary: number;
  age: number;
  downPayment: number;
  annualRatePct: number;
  monthlyDebts: number;
  termOverrideYears: number | null;
  incomeMode: IncomeMode;
  secondAnnualSalary: number;
  dependents: number;
  needsCar: boolean;
  cars: number;
  carPaymentEach: number;
  carRunningEach: number;
  onChange: (patch: Partial<Record<string, number | boolean | string>>) => void;
}

export function HouseholdPanel(p: Props) {
  const fmt = (n: number) => formatMoney(n, p.country.currency);

  const hh = useMemo(
    () =>
      computeHousehold({
        primaryAnnualSalary: p.primaryAnnualSalary,
        secondAnnualSalary: p.secondAnnualSalary,
        incomeMode: p.incomeMode,
        dependents: p.dependents,
        monthlyDebts: p.monthlyDebts,
        needsCar: p.needsCar,
        cars: p.cars,
        carPaymentEach: p.carPaymentEach,
        carRunningEach: p.carRunningEach,
      }),
    [p]
  );

  // Max home price in three scenarios, same down payment + rate + term:
  const term = p.termOverrideYears ?? undefined;
  const base = (salary: number, debts: number) =>
    computeAffordability({
      annualSalary: salary,
      age: p.age,
      downPayment: p.downPayment,
      annualRatePct: p.annualRatePct,
      monthlyDebts: debts,
      termOverrideYears: term,
    }).maxHomePrice;

  // Single earner, no extras → the raw reach.
  const singleReach = base(p.primaryAnnualSalary, p.monthlyDebts);
  // Household income (haircut applied), no car/kids yet → what two incomes add.
  const incomeReach = base(hh.effectiveAnnualIncome, p.monthlyDebts);
  // Household income minus the real obligations → the honest reach. The car + kids
  // are cash that leaves your pocket BEFORE housing, so treat them as reducing the
  // income that can go anywhere (this moves BOTH the 28% front-end and 36% back-end
  // caps — otherwise, on a front-end-bound budget, a car would look free).
  // Reduce the income that feeds the 28% front-end cap by exactly the obligations
  // (obligations / 0.28 of "income" removes `obligations` of housing room). Keep the
  // ORIGINAL debts here so we don't also penalise the same money in the back-end.
  const obligationsAsIncome = (hh.extraMonthlyObligations * 12) / 0.28;
  const realReach = base(
    Math.max(0, hh.effectiveAnnualIncome - obligationsAsIncome),
    p.monthlyDebts
  );

  const carKidsDrag = Math.max(0, incomeReach - realReach);

  return (
    <section className="mt-8 rounded-2xl border border-black/10 bg-white/70 p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <HouseholdIcon className="h-5 w-5 text-accent" />
        <h2 className="font-display text-[1.75rem] font-semibold leading-[1.05] tracking-[-0.02em] sm:text-[2rem]">Who lives here</h2>
      </div>
      <p className="mt-1 text-sm text-ink/70 leading-relaxed">
        The headline number assumes one earner, no kids, no car. Real life moves it — up with a
        second income, down with the people and the car you actually have.
      </p>

      {/* income mode */}
      <div className="mt-5 inline-flex rounded-xl border border-black/10 p-1 bg-[#fbf8f2]">
        {(["single", "dual"] as IncomeMode[]).map((m) => (
          <button
            key={m}
            onClick={() => p.onChange({ incomeMode: m })}
            className={`min-w-[120px] rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              p.incomeMode === m ? "bg-accent text-white" : "text-ink/70 hover:text-ink"
            }`}
          >
            {m === "single" ? "Single income" : "Dual income"}
          </button>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {p.incomeMode === "dual" && (
          <NumField
            label={`Partner's gross salary (${p.country.currency}/yr)`}
            value={p.secondAnnualSalary}
            onChange={(n) => p.onChange({ secondAnnualSalary: n })}
          />
        )}
        <NumField
          label="Dependents (kids / people you support)"
          value={p.dependents}
          onChange={(n) => p.onChange({ dependents: n })}
        />
      </div>

      {/* car */}
      <div className="mt-4">
        <label className="flex items-center gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={p.needsCar}
            onChange={(e) => p.onChange({ needsCar: e.target.checked })}
            className="h-4 w-4 accent-[#3ECF8E]"
          />
          <span className="inline-flex items-center gap-1.5 text-sm text-ink/85">
            <RoadIcon className="h-4 w-4 text-ink/60" />
            Need a car (outside a transit core, a family usually does)
          </span>
        </label>
        {p.needsCar && (
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <NumField label="How many cars" value={p.cars} onChange={(n) => p.onChange({ cars: n })} />
            <NumField
              label={`Loan/lease each (${p.country.currency}/mo)`}
              value={p.carPaymentEach}
              onChange={(n) => p.onChange({ carPaymentEach: n })}
            />
            <NumField
              label={`Fuel + insurance + upkeep each (${p.country.currency}/mo)`}
              value={p.carRunningEach}
              onChange={(n) => p.onChange({ carRunningEach: n })}
            />
          </div>
        )}
      </div>

      {/* the reach comparison */}
      <div className="mt-6 grid grid-cols-1 xs:grid-cols-3 gap-2 text-center">
        <Reach label="On one income" value={fmt(singleReach)} icon={UserIcon} />
        <Reach
          label={p.incomeMode === "dual" ? "With both incomes" : "Income counted"}
          value={fmt(incomeReach)}
          icon={HouseholdIcon}
          up={incomeReach > singleReach}
        />
        <Reach label="After car + kids" value={fmt(realReach)} icon={RoadIcon} accent />
      </div>

      {/* plain notes */}
      <div className="mt-4 space-y-2">
        {hh.notes.map((n, i) => (
          <p key={i} className="flex gap-2 text-sm text-ink/80 leading-relaxed">
            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent/70" />
            {n}
          </p>
        ))}
        {carKidsDrag > 0 && (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-3 text-sm text-ink/85 leading-relaxed">
            The car and dependents pull your reach down by about{" "}
            <span className="font-semibold text-amber-700">{fmt(carKidsDrag)}</span> of home — real
            money the sticker calculator never shows.
          </p>
        )}
      </div>
    </section>
  );
}

function Reach({
  label,
  value,
  icon: Icon,
  up,
  accent,
}: {
  label: string;
  value: string;
  icon: (p: { className?: string }) => JSX.Element;
  up?: boolean;
  accent?: boolean;
}) {
  return (
    <div className="min-w-0 rounded-xl border border-black/10 bg-white/70 p-3">
      <Icon className={`mx-auto h-4 w-4 ${accent ? "text-accent" : "text-ink/50"}`} />
      <div className="mt-1 text-[10px] uppercase tracking-wider text-ink/50 leading-tight">{label}</div>
      <div className={`mt-0.5 text-sm sm:text-base font-semibold tabular-nums break-words ${accent ? "text-accent" : ""}`}>
        {value}
      </div>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
}) {
  return (
    <label className="block">
      <span className="block text-xs text-ink/60 mb-1.5">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        value={value || ""}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full rounded-lg border border-black/10 bg-[#fbf8f2] px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none"
      />
    </label>
  );
}
