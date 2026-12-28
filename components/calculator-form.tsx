"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { COUNTRIES, Country, findCountry } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { HomeIcon, CoinsIcon, ScalesIcon, ShieldIcon, WrenchIcon, BuildingIcon, BoltIcon, ExternalIcon } from "./icons";

const ease = [0.16, 1, 0.3, 1] as const;

export interface FormState {
  // Where you live now — the salary below is in THIS country's currency.
  homeCountryCode: string;
  // Where you're thinking of moving — drives all the affordability math.
  countryCode: string;
  annualSalary: number;
  age: number;
  downPayment: number;
  annualRatePct: number;
  monthlyDebts: number;
  // null = derive the term from age (the default). A number overrides it.
  termOverrideYears: number | null;
  // Ownership cost assumptions (were hardcoded in the rent-vs-own panel; now editable).
  propertyTaxPct: number;
  insurancePct: number;
  maintenancePct: number;
  monthlyHoa: number;
  monthlyUtilities: number;
  rentGrowthPct: number;
  appreciationPct: number;
  // Household — who actually lives here (drives the single-vs-dual reach + car/kids).
  incomeMode: "single" | "dual";
  secondAnnualSalary: number;
  dependents: number;
  needsCar: boolean;
  cars: number;
  carPaymentEach: number;
  carRunningEach: number;
}

export function defaultForm(): FormState {
  return {
    // A relatable default journey: earning in Canada, considering a move to Portugal.
    homeCountryCode: "CA",
    countryCode: "PT",
    annualSalary: 90000,
    age: 30,
    downPayment: 60000,
    annualRatePct: 5.5,
    monthlyDebts: 0,
    termOverrideYears: null,
    propertyTaxPct: 1.0,
    insurancePct: 0.4,
    maintenancePct: 1.0,
    monthlyHoa: 0,
    monthlyUtilities: 150,
    rentGrowthPct: 3,
    appreciationPct: 3,
    incomeMode: "single",
    secondAnnualSalary: 60000,
    dependents: 0,
    needsCar: false,
    cars: 1,
    carPaymentEach: 450,
    carRunningEach: 350,
  };
}

// The mortgage term from age, mirrored here so the form can show the default.
function termFromAge(age: number): number {
  return Math.min(30, Math.max(5, 70 - age));
}

// ---- Primitives ------------------------------------------------------------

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
      <span className="flex items-baseline justify-between gap-3">
        <span className="text-sm font-semibold text-ink">{label}</span>
        {hint && <span className="shrink-0 font-mono text-[10px] uppercase tracking-wide text-ink/45">{hint}</span>}
      </span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

const inputCls =
  "w-full rounded-xl bg-white border border-black/10 px-4 py-3 text-ink tabular-nums " +
  "placeholder:text-ink/40 focus:border-accent/60 focus:outline-none focus:ring-2 " +
  "focus:ring-accent/20 transition-[border-color,box-shadow] duration-150 ease-house";

/** A money input that shows live thousands-grouping while you type. */
function MoneyInput({
  value,
  symbol,
  onChange,
  placeholder,
}: {
  value: number;
  symbol: string;
  onChange: (n: number) => void;
  placeholder?: string;
}) {
  // Keep a local string so the field can be empty / mid-edit without fighting state.
  const [text, setText] = useState(value ? value.toLocaleString("en-US") : "");
  const focused = useRef(false);

  // Reflect external changes (presets, country switch) when not actively typing.
  useEffect(() => {
    if (!focused.current) setText(value ? value.toLocaleString("en-US") : "");
  }, [value]);

  function handle(raw: string) {
    const digits = raw.replace(/[^\d]/g, "");
    const n = digits === "" ? 0 : Math.max(0, parseInt(digits, 10));
    setText(digits === "" ? "" : n.toLocaleString("en-US"));
    onChange(n);
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink/55">
        {symbol}
      </span>
      <input
        type="text"
        inputMode="numeric"
        placeholder={placeholder}
        className={`${inputCls} pl-10`}
        value={text}
        onFocus={() => (focused.current = true)}
        onBlur={() => (focused.current = false)}
        onChange={(e) => handle(e.target.value)}
      />
    </div>
  );
}

/** Tap-to-fill chips. The active value gets the accent. */
function Chips({
  options,
  value,
  onPick,
}: {
  options: { label: string; value: number }[];
  value: number;
  onPick: (v: number) => void;
}) {
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = Math.abs(o.value - value) < 1;
        return (
          <button
            key={o.label}
            type="button"
            onClick={() => onPick(o.value)}
            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors duration-150 ease-house ${
              active
                ? "border-ink bg-ink text-white shadow-sm"
                : "border-black/15 bg-white text-ink/65 hover:border-ink/30 hover:text-ink"
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ---- Searchable country picker ---------------------------------------------

function CountryPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (code: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const current = findCountry(value) as Country;

  const matches = COUNTRIES.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.name.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q)
    );
  });

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  function pick(code: string) {
    onChange(code);
    setOpen(false);
    setQuery("");
  }

  return (
    <div className="relative" ref={boxRef}>
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setQuery("");
          setActive(0);
        }}
        className={`${inputCls} flex items-center justify-between text-left`}
      >
        <span className="flex items-center gap-2">
          <HomeIcon size={16} className="text-ink/55" />
          <span className="text-ink">{current.name}</span>
          <span className="text-xs text-ink/55">
            {current.symbol} {current.currency}
          </span>
        </span>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={`text-ink/55 transition-transform duration-150 ease-house ${open ? "rotate-180" : ""}`}>
          <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15, ease }}
            className="absolute z-20 mt-2 w-full overflow-hidden rounded-xl border border-black/10 bg-white shadow-xl shadow-black/10"
          >
            <div className="p-2">
              <input
                autoFocus
                type="text"
                placeholder="Search country or currency…"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setActive((a) => Math.min(matches.length - 1, a + 1));
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setActive((a) => Math.max(0, a - 1));
                  } else if (e.key === "Enter" && matches[active]) {
                    e.preventDefault();
                    pick(matches[active].code);
                  } else if (e.key === "Escape") {
                    setOpen(false);
                  }
                }}
                className="w-full rounded-lg bg-white/70 border border-black/10 px-3 py-2 text-sm text-ink placeholder:text-ink/55/60 focus:border-accent/60 focus:outline-none"
              />
            </div>
            <div className="max-h-64 overflow-y-auto pb-1">
              {matches.length === 0 && (
                <div className="px-4 py-3 text-sm text-ink/55">No country matches that.</div>
              )}
              {matches.map((c, i) => (
                <button
                  key={c.code}
                  type="button"
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(c.code)}
                  className={`flex w-full items-center justify-between px-4 py-2 text-left text-sm transition-colors duration-100 ${
                    i === active ? "bg-accent/15 text-ink" : "text-ink/80 hover:bg-[#fbf8f2]"
                  } ${c.code === value ? "font-medium" : ""}`}
                >
                  <span>{c.name}</span>
                  <span className="text-xs text-ink/55">
                    {c.symbol} {c.currency}
                  </span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ---- The form ---------------------------------------------------------------

export function CalculatorForm({
  state,
  onChange,
}: {
  state: FormState;
  onChange: (next: FormState) => void;
}) {
  const country = findCountry(state.countryCode) as Country; // destination
  const homeCountry = findCountry(state.homeCountryCode) as Country; // where you earn now
  const [showCosts, setShowCosts] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    const next = { ...state, [key]: value };
    // When the destination changes, pre-fill its typical mortgage rate.
    if (key === "countryCode") {
      const c = findCountry(value as string);
      if (c) next.annualRatePct = c.avgMortgageRate;
    }
    onChange(next);
  }

  // A "typical local home" for this country + salary — anchors the down-payment %.
  // Both salary and down payment are entered in the HOME currency, so this stays
  // internally consistent as a rough % anchor.
  const typicalHome = Math.max(1, country.priceToIncome * state.annualSalary);
  const downPct = Math.round((state.downPayment / typicalHome) * 100);

  // Salary presets, sensible rungs in the home currency.
  const salaryStep = state.annualSalary >= 1_000_000 ? 500_000 : 30_000;
  const salaryPresets = [1, 2, 3, 5].map((m) => ({
    label: formatMoney(salaryStep * m, homeCountry.currency),
    value: salaryStep * m,
  }));

  // Down-payment presets as % of the typical home.
  const downPresets = [5, 10, 20, 35].map((p) => ({
    label: `${p}%`,
    value: Math.round((typicalHome * p) / 100),
  }));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-2 border-b border-black/10 pb-3">
        <span className="grid h-6 w-6 place-items-center rounded-full bg-accent text-[11px] font-bold text-white">1</span>
        <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-ink/60">
          Your move
        </span>
      </div>

      <Field label="I earn in" hint="where you live now">
        <CountryPicker value={state.homeCountryCode} onChange={(code) => set("homeCountryCode", code)} />
      </Field>

      <Field label="Gross annual salary" hint={`${homeCountry.currency} / year`}>
        <MoneyInput
          value={state.annualSalary}
          symbol={homeCountry.symbol}
          onChange={(n) => set("annualSalary", n)}
          placeholder="e.g. 90,000"
        />
        <Chips options={salaryPresets} value={state.annualSalary} onPick={(v) => set("annualSalary", v)} />
      </Field>

      <Field label="Moving to" hint="the country you're weighing up">
        <CountryPicker value={state.countryCode} onChange={(code) => set("countryCode", code)} />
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
        <span className="mt-1 block text-[11px] text-ink/55">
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
        <span className="mt-1 flex items-center justify-between gap-2 text-[11px] text-ink/55">
          <span>A shorter term means less lifetime interest; a longer one, a bigger loan.</span>
          {state.termOverrideYears != null && (
            <button
              type="button"
              onClick={() => set("termOverrideYears", null)}
              className="shrink-0 text-accent transition-colors duration-150 hover:text-accent/80"
            >
              reset to age
            </button>
          )}
        </span>
      </Field>

      <Field label="Savings for a down payment" hint={`${homeCountry.currency} you'd bring`}>
        <MoneyInput
          value={state.downPayment}
          symbol={homeCountry.symbol}
          onChange={(n) => set("downPayment", n)}
          placeholder="e.g. 50,000"
        />
        <Chips options={downPresets} value={state.downPayment} onPick={(v) => set("downPayment", v)} />
        <span className="mt-2 block text-[11px] text-ink/55">
          That&apos;s{" "}
          <span className={downPct >= 20 ? "text-accent" : "text-ink/80"}>≈ {downPct}%</span> of a
          typical local home.{" "}
          {downPct < 20 && <span className="text-ink/55">Under 20% usually means mortgage insurance.</span>}
        </span>
      </Field>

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

      <Field label="Monthly debts" hint={homeCountry.currency}>
        <MoneyInput
          value={state.monthlyDebts}
          symbol={homeCountry.symbol}
          onChange={(n) => set("monthlyDebts", n)}
          placeholder="0"
        />
      </Field>

      <p className="pt-1 text-[11px] leading-relaxed text-ink/55">
        Monthly debts = car loans, student loans, card minimums. They eat into the 36% rule.
      </p>

      {/* Ownership cost assumptions — the fields that were hidden in the engine. */}
      <div className="rounded-xl border border-black/10 bg-white/70">
        <button
          type="button"
          onClick={() => setShowCosts((s) => !s)}
          className="flex w-full items-center gap-2 px-4 py-3 text-left"
        >
          <ScalesIcon size={16} className="text-accent" />
          <span className="text-sm font-medium text-ink">Ownership cost assumptions</span>
          <span className="ml-auto text-[11px] text-ink/55">{showCosts ? "hide" : "edit"}</span>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={`text-ink/55 transition-transform duration-150 ease-house ${showCosts ? "rotate-180" : ""}`}>
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <AnimatePresence initial={false}>
          {showCosts && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease }}
              className="overflow-hidden"
            >
              <div className="space-y-4 border-t border-black/10 px-4 py-4">
                <PctRow icon={<ScalesIcon size={15} />} label="Property tax" value={state.propertyTaxPct} max={5} onChange={(v) => set("propertyTaxPct", v)} note="of home value / year" />
                <PctRow icon={<ShieldIcon size={15} />} label="Home insurance" value={state.insurancePct} max={3} onChange={(v) => set("insurancePct", v)} note="of home value / year" />
                <PctRow icon={<WrenchIcon size={15} />} label="Maintenance" value={state.maintenancePct} max={4} onChange={(v) => set("maintenancePct", v)} note="the ‘1% rule’" />
                <div className="grid grid-cols-2 gap-3">
                  <Field label="HOA / strata / mo" hint={country.currency}>
                    <MoneyInput value={state.monthlyHoa} symbol={country.symbol} onChange={(n) => set("monthlyHoa", n)} placeholder="0" />
                  </Field>
                  <Field label="Utilities / mo" hint={country.currency}>
                    <MoneyInput value={state.monthlyUtilities} symbol={country.symbol} onChange={(n) => set("monthlyUtilities", n)} placeholder="150" />
                  </Field>
                </div>
                <PctRow icon={<BoltIcon size={15} />} label="Rent rises / year" value={state.rentGrowthPct} max={10} onChange={(v) => set("rentGrowthPct", v)} note="how fast rent climbs" />
                <PctRow icon={<BuildingIcon size={15} />} label="Home price growth" value={state.appreciationPct} max={10} onChange={(v) => set("appreciationPct", v)} note="assumed appreciation" />
                <button
                  type="button"
                  onClick={() => {
                    const d = defaultForm();
                    onChange({
                      ...state,
                      propertyTaxPct: d.propertyTaxPct,
                      insurancePct: d.insurancePct,
                      maintenancePct: d.maintenancePct,
                      monthlyHoa: d.monthlyHoa,
                      monthlyUtilities: d.monthlyUtilities,
                      rentGrowthPct: d.rentGrowthPct,
                      appreciationPct: d.appreciationPct,
                    });
                  }}
                  className="text-[11px] text-accent transition-colors duration-150 hover:text-accent/80"
                >
                  reset to typical figures
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function PctRow({
  icon,
  label,
  value,
  max,
  onChange,
  note,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  max: number;
  onChange: (v: number) => void;
  note: string;
}) {
  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-ink/55">{icon}</span>
        <span className="text-sm text-ink/90">{label}</span>
        <span className="ml-auto font-mono text-xs text-accent tabular-nums">{value}%</span>
      </div>
      <input
        type="range"
        min={0}
        max={max}
        step={0.1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-1.5 w-full"
      />
      <span className="mt-0.5 block text-[10px] text-ink/55">{note}</span>
    </div>
  );
}
