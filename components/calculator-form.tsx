"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { COUNTRIES, Country, findCountry } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { convertByPpp } from "@/lib/ppp";
import {
  HomeIcon,
  ScalesIcon,
  ShieldIcon,
  WrenchIcon,
  BuildingIcon,
  BoltIcon,
  CompareIcon,
  KeyIcon,
  SwapIcon,
} from "./icons";

const ease = [0.16, 1, 0.3, 1] as const;

export interface FormState {
  /** "stay" = buying where you already live. "move" = buying after a move. */
  mode: "stay" | "move";
  /** The country you earn in — every money input is in this currency. */
  homeCountryCode: string;
  /** The destination you're pricing a life in. Ignored while mode is "stay". */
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
    mode: "move",
    // Defaults to a Canadian salary and a move to Portugal — CAD figures throughout.
    homeCountryCode: "CA",
    countryCode: "PT",
    annualSalary: 90000,
    age: 30,
    downPayment: 60000,
    annualRatePct: findCountry("PT")?.avgMortgageRate ?? 3.7,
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

/** The country the numbers are actually priced in for this form. */
export function destCodeFor(state: FormState): string {
  return state.mode === "stay" ? state.homeCountryCode : state.countryCode;
}

// The mortgage term from age, mirrored here so the form can show the default.
function termFromAge(age: number): number {
  return Math.min(30, Math.max(5, 70 - age));
}

// Round a PPP-converted amount to a human figure (nearest half-decade).
function niceRound(n: number): number {
  if (!isFinite(n) || n <= 0) return 0;
  const mag = Math.pow(10, Math.floor(Math.log10(n)));
  const step = mag / 2;
  return Math.round(n / step) * step;
}

// ---- Primitives ------------------------------------------------------------

function Field({
  id,
  label,
  value,
  hint,
  children,
}: {
  id: string;
  label: string;
  value?: React.ReactNode;
  hint?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-[13px] font-medium text-ink sm:text-sm">
          {label}
        </label>
        {value != null && (
          <span className="inline-flex h-6 min-w-[3.5rem] items-center justify-center rounded-md border border-ink/10 bg-white/80 px-2 font-mono text-[11px] font-medium tabular-nums text-ink">
            {value}
          </span>
        )}
      </div>
      <div className="mt-2">{children}</div>
      {hint != null && <p className="mt-2 text-[11px] leading-relaxed text-ink/65">{hint}</p>}
    </div>
  );
}

const inputCls =
  "w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-[15px] text-ink tabular-nums " +
  "placeholder:text-ink/40 focus:border-accent/70 focus:outline-none focus:ring-2 " +
  "focus:ring-accent/20 transition-[border-color,box-shadow] duration-150 ease-house";

/** A money input that shows live thousands-grouping while you type. */
function MoneyInput({
  id,
  value,
  symbol,
  onChange,
  placeholder,
}: {
  id: string;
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

  // Make room for multi-character symbols (C$, HK$, KSh, د.إ…).
  const padLeft = `${(symbol.length * 0.62 + 1.3).toFixed(2)}rem`;

  return (
    <div className="relative">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[15px] text-ink/55"
      >
        {symbol}
      </span>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        className={inputCls}
        style={{ paddingLeft: padLeft }}
        value={text}
        onFocus={() => (focused.current = true)}
        onBlur={() => (focused.current = false)}
        onChange={(e) => handle(e.target.value)}
      />
    </div>
  );
}

/** Tap-to-fill chips. The active value gets the ink pill. */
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
    <div className="mt-2.5 flex flex-wrap gap-1.5">
      {options.map((o) => {
        const active = Math.abs(o.value - value) < 1;
        return (
          <button
            key={o.label}
            type="button"
            onClick={() => onPick(o.value)}
            aria-pressed={active}
            className={`rounded-full border px-3 py-1.5 text-[11px] font-medium tabular-nums transition-colors duration-150 ease-house ${
              active
                ? "border-ink bg-ink text-paper"
                : "border-ink/15 bg-white text-ink/70 hover:border-ink/40 hover:text-ink"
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
  id,
  value,
  onChange,
  icon,
}: {
  id: string;
  value: string;
  onChange: (code: string) => void;
  icon: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const current = findCountry(value) as Country;
  const listboxId = `${id}-listbox`;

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
    triggerRef.current?.focus();
  }

  return (
    <div className="relative" ref={boxRef}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => {
          setOpen((o) => !o);
          setQuery("");
          setActive(0);
        }}
        className={`${inputCls} flex items-center justify-between gap-3 text-left`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className="shrink-0 text-ink/55" aria-hidden="true">
            {icon}
          </span>
          <span className="truncate text-ink">{current.name}</span>
          <span className="shrink-0 text-xs text-ink/60">
            {current.symbol} {current.currency}
          </span>
        </span>
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
          className={`shrink-0 text-ink/55 transition-transform duration-150 ease-house ${open ? "rotate-180" : ""}`}
        >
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
            className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-ink/10 bg-sheet shadow-xl shadow-ink/20"
          >
            <div className="border-b border-ink/10 p-2">
              <input
                autoFocus
                type="text"
                role="combobox"
                aria-expanded={open}
                aria-controls={listboxId}
                aria-label="Search countries"
                aria-activedescendant={
                  matches[active] ? `${id}-opt-${matches[active].code}` : undefined
                }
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
                    triggerRef.current?.focus();
                  }
                }}
                className="w-full rounded-lg border border-ink/10 bg-white px-3 py-2 text-sm text-ink placeholder:text-ink/45 focus:border-accent/70 focus:outline-none"
              />
            </div>
            <ul id={listboxId} role="listbox" aria-label="Countries" className="max-h-64 overflow-y-auto pb-1">
              {matches.length === 0 && (
                <li className="px-4 py-3 text-sm text-ink/60">No country matches that.</li>
              )}
              {matches.map((c, i) => (
                <li key={c.code} role="option" id={`${id}-opt-${c.code}`} aria-selected={c.code === value}>
                  <button
                    type="button"
                    tabIndex={-1}
                    onMouseEnter={() => setActive(i)}
                    onClick={() => pick(c.code)}
                    className={`flex w-full items-center justify-between gap-3 px-4 py-2 text-left text-sm transition-colors duration-100 ${
                      i === active ? "bg-paper text-ink" : "text-ink/80"
                    } ${c.code === value ? "font-semibold" : ""}`}
                  >
                    <span>{c.name}</span>
                    <span className="flex items-center gap-2 text-xs text-ink/55">
                      {c.symbol} {c.currency}
                      {c.code === value && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" className="text-accent">
                          <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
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
  const home = findCountry(state.homeCountryCode) as Country;
  const dest = findCountry(destCodeFor(state)) as Country;
  const [showCosts, setShowCosts] = useState(false);

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    const next = { ...state, [key]: value };

    if (key === "homeCountryCode") {
      const from = findCountry(state.homeCountryCode);
      const to = findCountry(value as string);
      if (from && to && from.code !== to.code) {
        // Money is entered where you live, so a new home converts every figure at
        // purchasing-power parity and snaps it to a human number.
        next.annualSalary = niceRound(convertByPpp(state.annualSalary, from.pppFallback, to.pppFallback));
        next.downPayment = niceRound(convertByPpp(state.downPayment, from.pppFallback, to.pppFallback));
        next.monthlyDebts = niceRound(convertByPpp(state.monthlyDebts, from.pppFallback, to.pppFallback));
        next.monthlyHoa = niceRound(convertByPpp(state.monthlyHoa, from.pppFallback, to.pppFallback));
        next.monthlyUtilities = niceRound(convertByPpp(state.monthlyUtilities, from.pppFallback, to.pppFallback));
      }
      if (state.mode === "stay" && to) {
        // Staying put means destination === home, so the rate follows you.
        next.countryCode = to.code;
        next.annualRatePct = to.avgMortgageRate;
      }
    }

    if (key === "countryCode") {
      const to = findCountry(value as string);
      // A new destination gets its typical mortgage rate.
      if (to) next.annualRatePct = to.avgMortgageRate;
    }

    if (key === "mode") {
      if (value === "stay") {
        next.countryCode = state.homeCountryCode;
        next.annualRatePct = home.avgMortgageRate;
      } else if (state.countryCode === state.homeCountryCode) {
        // Leaving "stay" with a destination identical to home: nothing to convert.
        next.annualRatePct = dest.avgMortgageRate;
      }
    }

    onChange(next);
  }

  /** What this salary is worth where you're going, for the % hints below. */
  const destSalary = convertByPpp(state.annualSalary, home.pppFallback, dest.pppFallback);
  // A "typical local home" in the destination — anchors the down-payment %.
  const typicalDestHome = Math.max(1, dest.priceToIncome * destSalary);
  const downInDest = convertByPpp(state.downPayment, home.pppFallback, dest.pppFallback);
  const downPct = Math.round((downInDest / typicalDestHome) * 100);

  // Quick salary picks anchored on a PPP-equivalent of the Canadian default, so
  // the chips mean something in every currency and never move while typing.
  const salaryBaseline = Math.max(6000, 90000 * (home.pppFallback / 1.26));
  const salaryPresets = [0.5, 1, 1.5, 2.5].map((m) => {
    const v = niceRound(salaryBaseline * m);
    return { label: formatMoney(v, home.currency), value: v };
  });

  // Down-payment presets as % of a typical home in the destination, back in home money.
  const downPresets = [5, 10, 20, 35].map((p) => ({
    label: `${p}%`,
    value: niceRound(convertByPpp((typicalDestHome * p) / 100, dest.pppFallback, home.pppFallback)),
  }));

  const termYears = state.termOverrideYears ?? termFromAge(state.age);
  const isStay = state.mode === "stay";

  // Swap the two ends of the move: you now earn where you were going, so every
  // money figure re-converts into the new home currency at PPP.
  function swapEnds() {
    if (state.homeCountryCode === state.countryCode) return;
    const from = findCountry(state.homeCountryCode);
    const to = findCountry(state.countryCode);
    if (!from || !to) return;
    const conv = (n: number) => niceRound(convertByPpp(n, from.pppFallback, to.pppFallback));
    onChange({
      ...state,
      homeCountryCode: to.code,
      countryCode: from.code,
      annualRatePct: from.avgMortgageRate, // destination is now `from`
      annualSalary: conv(state.annualSalary),
      downPayment: conv(state.downPayment),
      monthlyDebts: conv(state.monthlyDebts),
      monthlyHoa: conv(state.monthlyHoa),
      monthlyUtilities: conv(state.monthlyUtilities),
    });
  }

  // A compact, honest PPP readout for the journey row: what one unit of home money
  // is worth in the destination (same basket, not the FX rate).
  const pppPerHomeUnit = home.pppFallback > 0 ? dest.pppFallback / home.pppFallback : 1;
  const pppReadout = `${home.symbol}1 ≈ ${dest.symbol}${
    pppPerHomeUnit >= 100
      ? Math.round(pppPerHomeUnit).toLocaleString("en-US")
      : pppPerHomeUnit.toFixed(2)
  } in real buying power`;

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 border-b border-ink/10 pb-4">
        <div>
          <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent">
            Step 1 · Your details
          </div>
          <h2 className="mt-1.5 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] text-ink">
            Deal yourself in
          </h2>
        </div>
        <p className="hidden text-right text-[11px] leading-relaxed text-ink/60 sm:block">
          Nothing is saved.
          <br />
          Every number moves the card live.
        </p>
      </div>

      {/* The first decision isn't a number — it's which question you're asking. */}
      <div>
        <div
          role="group"
          aria-label="What are you deciding?"
          className="grid gap-2 rounded-2xl border border-ink/10 bg-white/60 p-1.5 sm:grid-cols-2"
        >
          <button
            type="button"
            aria-pressed={isStay}
            onClick={() => set("mode", "stay")}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors duration-150 ease-house ${
              isStay ? "bg-felt text-paper" : "text-ink/75 hover:bg-ink/[0.06] hover:text-ink"
            }`}
          >
            <span
              aria-hidden="true"
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                isStay ? "bg-gold/20 text-gold" : "bg-ink/[0.07] text-ink/60"
              }`}
            >
              <KeyIcon size={15} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold">Buying where I live</span>
              <span className={`block text-[11px] ${isStay ? "text-paper/70" : "text-ink/55"}`}>
                One country, one currency
              </span>
            </span>
          </button>
          <button
            type="button"
            aria-pressed={!isStay}
            onClick={() => set("mode", "move")}
            className={`flex items-center gap-3 rounded-xl px-4 py-3 text-left transition-colors duration-150 ease-house ${
              !isStay ? "bg-felt text-paper" : "text-ink/75 hover:bg-ink/[0.06] hover:text-ink"
            }`}
          >
            <span
              aria-hidden="true"
              className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                !isStay ? "bg-gold/20 text-gold" : "bg-ink/[0.07] text-ink/60"
              }`}
            >
              <CompareIcon size={15} />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold">Moving somewhere new</span>
              <span className={`block text-[11px] ${!isStay ? "text-paper/70" : "text-ink/55"}`}>
                Your salary, converted at PPP
              </span>
            </span>
          </button>
        </div>
      </div>

      {isStay ? (
        <Field
          id="home-country"
          label="Country you live in"
          hint="Every figure stays in this country's own currency — no conversion, just the lender math."
        >
          <CountryPicker
            id="home-country"
            value={state.homeCountryCode}
            onChange={(code) => set("homeCountryCode", code)}
            icon={<HomeIcon size={16} />}
          />
        </Field>
      ) : (
        <div>
          {/* The move as one journey: From → To, with a swap and a live PPP readout. */}
          <div className="grid items-end gap-2 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <Field id="home-country" label="From — I earn in">
              <CountryPicker
                id="home-country"
                value={state.homeCountryCode}
                onChange={(code) => set("homeCountryCode", code)}
                icon={<HomeIcon size={16} />}
              />
            </Field>

            {/* Swap — centred on the arrow between the two pickers. */}
            <div className="flex items-center justify-center pb-1.5 sm:pb-2.5">
              <button
                type="button"
                onClick={swapEnds}
                disabled={state.homeCountryCode === state.countryCode}
                aria-label={`Swap: earn in ${dest.name}, move to ${home.name}`}
                title="Swap the two countries"
                className="group grid h-9 w-9 place-items-center rounded-full border border-ink/15 bg-white text-ink/60 transition-colors duration-150 ease-house hover:border-accent/50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
              >
                <SwapIcon size={17} className="transition-transform duration-200 group-hover:rotate-180" />
              </button>
            </div>

            <Field id="dest-country" label="To — pricing a life in">
              <CountryPicker
                id="dest-country"
                value={state.countryCode}
                onChange={(code) => set("countryCode", code)}
                icon={<BuildingIcon size={16} />}
              />
            </Field>
          </div>

          {/* The journey, said in words, with the live PPP relationship. */}
          <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] leading-relaxed text-ink/65">
            {state.countryCode === state.homeCountryCode ? (
              <span>
                That&apos;s where you already are — pick another country, or switch to{" "}
                <span className="font-medium text-ink/80">“Buying where I live”</span>.
              </span>
            ) : (
              <>
                <span className="inline-flex items-center gap-1.5 font-medium text-ink/80">
                  {home.name}
                  <span aria-hidden="true" className="text-accent">
                    →
                  </span>
                  {dest.name}
                </span>
                <span aria-hidden="true" className="text-ink/30">
                  ·
                </span>
                <span className="font-mono text-[10px] tracking-wide text-ink/55">{pppReadout}</span>
              </>
            )}
          </p>
        </div>
      )}

      <Field
        id="salary"
        label="Gross annual salary"
        value={home.currency}
        hint={
          isStay
            ? "What you earn before tax, where you live."
            : `Your salary where you live. In ${dest.name} that buys what ${formatMoney(
                destSalary,
                dest.currency
              )} buys there.`
        }
      >
        <MoneyInput
          id="salary"
          value={state.annualSalary}
          symbol={home.symbol}
          onChange={(n) => set("annualSalary", n)}
          placeholder="e.g. 90,000"
        />
        <Chips options={salaryPresets} value={state.annualSalary} onPick={(v) => set("annualSalary", v)} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="age" label="Age" value={`${state.age}`} hint="Sets your loan length: lenders want it repaid by about 70.">
          <input
            id="age"
            type="range"
            min={18}
            max={65}
            value={state.age}
            onChange={(e) => set("age", Number(e.target.value))}
            className="w-full"
          />
        </Field>

        <Field
          id="term"
          label="Mortgage term"
          value={`${termYears}y`}
          hint={
            <span className="flex items-center justify-between gap-2">
              <span>{state.termOverrideYears == null ? "Auto from your age." : "Manual override."}</span>
              {state.termOverrideYears != null && (
                <button
                  type="button"
                  onClick={() => set("termOverrideYears", null)}
                  className="shrink-0 font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
                >
                  auto
                </button>
              )}
            </span>
          }
        >
          <input
            id="term"
            type="range"
            min={5}
            max={30}
            value={termYears}
            onChange={(e) => set("termOverrideYears", Number(e.target.value))}
            className="w-full"
          />
        </Field>
      </div>

      <Field
        id="downpayment"
        label="Savings for a down payment"
        value={home.currency}
        hint={
          <>
            That&apos;s{" "}
            <span className={downPct >= 20 ? "font-medium text-accent" : "font-medium text-ink"}>
              ≈ {downPct}%
            </span>{" "}
            of a {formatMoney(typicalDestHome, dest.currency)} typical home in {dest.name}
            {isStay ? "." : " once converted at PPP."}
            {downPct < 20 && " Under 20% usually means mortgage insurance."}
          </>
        }
      >
        <MoneyInput
          id="downpayment"
          value={state.downPayment}
          symbol={home.symbol}
          onChange={(n) => set("downPayment", n)}
          placeholder="e.g. 50,000"
        />
        <Chips options={downPresets} value={state.downPayment} onPick={(v) => set("downPayment", v)} />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="rate" label="Mortgage rate" value={`${state.annualRatePct}%`} hint={`Prefilled with ${dest.name}'s typical rate — edit it to test a deal.`}>
          <input
            id="rate"
            type="range"
            min={0}
            max={40}
            step={0.1}
            value={state.annualRatePct}
            onChange={(e) => set("annualRatePct", Number(e.target.value))}
            className="w-full"
          />
        </Field>

        <Field id="debts" label="Monthly debts" value={home.currency} hint="Car loans, student loans, card minimums — they eat into the 36% rule.">
          <MoneyInput
            id="debts"
            value={state.monthlyDebts}
            symbol={home.symbol}
            onChange={(n) => set("monthlyDebts", n)}
            placeholder="0"
          />
        </Field>
      </div>

      {/* Ownership cost assumptions — the fields that were hidden in the engine. */}
      <div className="rounded-2xl border border-ink/10 bg-white/50">
        <button
          type="button"
          onClick={() => setShowCosts((s) => !s)}
          aria-expanded={showCosts}
          aria-controls="cost-assumptions"
          className="flex w-full items-center gap-3 px-4 py-3.5 text-left"
        >
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-gold/20 text-gold-deep">
            <ScalesIcon size={15} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-medium text-ink sm:text-sm">
              Ownership cost assumptions
            </span>
            <span className="block text-[11px] text-ink/60">
              Tax, insurance, upkeep — the bills after you buy
            </span>
          </span>
          <span className="text-[11px] font-medium text-ink/60">{showCosts ? "hide" : "edit"}</span>
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            aria-hidden="true"
            className={`shrink-0 text-ink/55 transition-transform duration-150 ease-house ${showCosts ? "rotate-180" : ""}`}
          >
            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <AnimatePresence initial={false}>
          {showCosts && (
            <motion.div
              id="cost-assumptions"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease }}
              className="overflow-hidden"
            >
              <div className="space-y-4 border-t border-ink/10 px-4 py-4">
                <PctRow id="propertyTax" icon={<ScalesIcon size={15} />} label="Property tax" value={state.propertyTaxPct} max={5} onChange={(v) => set("propertyTaxPct", v)} note="of home value / year" />
                <PctRow id="insurance" icon={<ShieldIcon size={15} />} label="Home insurance" value={state.insurancePct} max={3} onChange={(v) => set("insurancePct", v)} note="of home value / year" />
                <PctRow id="maintenance" icon={<WrenchIcon size={15} />} label="Maintenance" value={state.maintenancePct} max={4} onChange={(v) => set("maintenancePct", v)} note="the ‘1% rule’" />
                <div className="grid grid-cols-2 gap-3">
                  <Field id="hoa" label="HOA / strata" value="per mo">
                    <MoneyInput id="hoa" value={state.monthlyHoa} symbol={home.symbol} onChange={(n) => set("monthlyHoa", n)} placeholder="0" />
                  </Field>
                  <Field id="utilities" label="Utilities" value="per mo">
                    <MoneyInput id="utilities" value={state.monthlyUtilities} symbol={home.symbol} onChange={(n) => set("monthlyUtilities", n)} placeholder="150" />
                  </Field>
                </div>
                <PctRow id="rentGrowth" icon={<BoltIcon size={15} />} label="Rent rises / year" value={state.rentGrowthPct} max={10} onChange={(v) => set("rentGrowthPct", v)} note="how fast rent climbs" />
                <PctRow id="appreciation" icon={<BuildingIcon size={15} />} label="Home price growth" value={state.appreciationPct} max={10} onChange={(v) => set("appreciationPct", v)} note="assumed appreciation" />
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
                  className="text-[11px] font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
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
  id,
  icon,
  label,
  value,
  max,
  onChange,
  note,
}: {
  id: string;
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
        <span className="text-ink/55" aria-hidden="true">
          {icon}
        </span>
        <label htmlFor={id} className="text-[13px] text-ink/90">
          {label}
        </label>
        <span className="ml-auto font-mono text-[11px] font-medium tabular-nums text-accent">
          {value}%
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        step={0.1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full"
      />
      <p className="mt-1.5 text-[10px] text-ink/60">{note}</p>
    </div>
  );
}
