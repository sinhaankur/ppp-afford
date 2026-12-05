"use client";

import { COUNTRIES, Country, findCountry } from "@/lib/countries";
import { formatMoney } from "@/lib/format";

export interface FormState {
  countryCode: string;
  annualSalary: number;
  age: number;
  downPayment: number;
  annualRatePct: number;
  monthlyDebts: number;
  // null = derive the term from age (the default). A number overrides it.
  termOverrideYears: number | null;
}

export function defaultForm(): FormState {
  return {
    countryCode: "US",
    annualSalary: 90000,
    age: 30,
    downPayment: 50000,
    annualRatePct: 6.5,
    monthlyDebts: 0,
    termOverrideYears: null,
  };
}

// The mortgage term from age, mirrored here so the form can show the default.
function termFromAge(age: number): number {
  return Math.min(30, Math.max(5, 70 - age));
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-paper/90">{label}</span>
        {hint && <span className="text-[11px] text-muted">{hint}</span>}
      </span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

const inputCls =
  "w-full rounded-xl bg-white/5 border border-white/10 px-4 py-3 text-paper " +
  "placeholder:text-muted focus:border-accent/60 focus:outline-none focus:ring-2 " +
  "focus:ring-accent/20 transition-colors duration-150";

export function CalculatorForm({
  state,
  onChange,
}: {
  state: FormState;
  onChange: (next: FormState) => void;
}) {
  const country = findCountry(state.countryCode) as Country;

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    const next = { ...state, [key]: value };
    // When the country changes, pre-fill its typical mortgage rate.
    if (key === "countryCode") {
      const c = findCountry(value as string);
      if (c) next.annualRatePct = c.avgMortgageRate;
    }
    onChange(next);
  }

  return (
    <div className="space-y-5">
      <Field label="Country" hint="where you'd live">
        <select
          className={inputCls}
          value={state.countryCode}
          onChange={(e) => set("countryCode", e.target.value)}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code} className="bg-ink">
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Gross annual salary" hint={country.currency}>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
            {country.symbol}
          </span>
          <input
            type="number"
            min={0}
            step={1000}
            className={`${inputCls} pl-10`}
            value={state.annualSalary}
            onChange={(e) => set("annualSalary", Math.max(0, Number(e.target.value)))}
          />
        </div>
      </Field>

      <Field label={`Age — ${state.age}`} hint="sets your loan length">
        <input
          type="range"
          min={18}
          max={65}
          value={state.age}
          onChange={(e) => set("age", Number(e.target.value))}
          className="w-full"
        />
        <span className="mt-1 block text-[11px] text-muted">
          A longer runway to retirement means a longer mortgage — and a bigger home within reach.
        </span>
      </Field>

      <Field
        label={`Mortgage term — ${state.termOverrideYears ?? termFromAge(state.age)} years`}
        hint={state.termOverrideYears == null ? "auto from age" : "manual"}
      >
        <input
          type="range"
          min={5}
          max={30}
          value={state.termOverrideYears ?? termFromAge(state.age)}
          onChange={(e) => set("termOverrideYears", Number(e.target.value))}
          className="w-full"
        />
        <span className="mt-1 flex items-center justify-between text-[11px] text-muted">
          <span>A shorter term means less lifetime interest; a longer one, a bigger loan.</span>
          {state.termOverrideYears != null && (
            <button
              type="button"
              onClick={() => set("termOverrideYears", null)}
              className="ml-2 shrink-0 text-accent hover:underline"
            >
              reset to age
            </button>
          )}
        </span>
      </Field>

      <Field label="Savings for a down payment" hint={country.currency}>
        <div className="relative">
          <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted">
            {country.symbol}
          </span>
          <input
            type="number"
            min={0}
            step={1000}
            className={`${inputCls} pl-10`}
            value={state.downPayment}
            onChange={(e) => set("downPayment", Math.max(0, Number(e.target.value)))}
          />
        </div>
      </Field>

      <div className="grid grid-cols-2 gap-4">
        <Field label={`Mortgage rate — ${state.annualRatePct}%`} hint="country avg">
          <input
            type="range"
            min={0}
            max={40}
            step={0.1}
            value={state.annualRatePct}
            onChange={(e) => set("annualRatePct", Number(e.target.value))}
            className="w-full"
          />
        </Field>

        <Field label="Monthly debts" hint={country.currency}>
          <input
            type="number"
            min={0}
            step={50}
            className={inputCls}
            value={state.monthlyDebts}
            onChange={(e) => set("monthlyDebts", Math.max(0, Number(e.target.value)))}
          />
        </Field>
      </div>

      <p className="pt-1 text-[11px] leading-relaxed text-muted">
        Monthly debts = car loans, student loans, card minimums. They eat into the 36% rule.
        Comfortable down payment here ≈ 20% of a{" "}
        {formatMoney(country.priceToIncome * state.annualSalary, country.currency)} typical local
        home.
      </p>
    </div>
  );
}
