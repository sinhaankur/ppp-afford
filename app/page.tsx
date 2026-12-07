"use client";

import { useEffect, useMemo, useState } from "react";
import { CalculatorForm, FormState, defaultForm } from "@/components/calculator-form";
import { ResultPanel } from "@/components/result-panel";
import { MachinePanel } from "@/components/machine-panel";
import { RentVsOwnPanel } from "@/components/rent-vs-own-panel";
import { HouseAnalysisPanel } from "@/components/house-analysis-panel";
import { HouseholdPanel } from "@/components/household-panel";
import { computeAffordability } from "@/lib/affordability";
import { findCountry } from "@/lib/countries";
import { PppResult } from "@/lib/ppp";
import { Reveal } from "@/components/reveal";
import { LiveDataPanel } from "@/components/live-data-panel";
import { MoneyFlowPanel } from "@/components/money-flow-panel";
import { BankEconomicsPanel } from "@/components/bank-economics-panel";
import { LifetimePanel } from "@/components/lifetime-panel";

// L2 groups → L3 panels. The deeper "Explore" step is organised into three accordion
// groups; each opens to reveal its panels, shown one at a time.
const GROUPS: { id: string; label: string; blurb: string; panels: { id: string; label: string }[] }[] = [
  {
    id: "money",
    label: "Your money",
    blurb: "Where the money goes, and who really lives here",
    panels: [
      { id: "flow", label: "How it connects" },
      { id: "household", label: "Who lives here" },
      { id: "lifetime", label: "A lifetime" },
    ],
  },
  {
    id: "market",
    label: "The market",
    blurb: "The country, the lenders, and the long game",
    panels: [
      { id: "live", label: "Country, live" },
      { id: "rent-vs-own", label: "Rent vs own" },
      { id: "machine", label: "The machine" },
      { id: "bank", label: "How the bank earns" },
    ],
  },
  {
    id: "home",
    label: "A specific home",
    blurb: "Paste a real listing and drill into it",
    panels: [{ id: "property", label: "Paste a listing" }],
  },
];

type Step = 1 | 2 | 3;

export default function Home() {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [ppp, setPpp] = useState<PppResult | null>(null);
  const [holdingYears, setHoldingYears] = useState(7);
  const [step, setStep] = useState<Step>(1);
  // Step 3 starts with all groups collapsed — the user picks what to explore (the
  // score already lives in step 2, so nothing is shown twice).
  const [openGroup, setOpenGroup] = useState<string>("");
  const [panel, setPanel] = useState("flow");

  // Fetch live PPP whenever the country changes.
  useEffect(() => {
    let cancelled = false;
    setPpp(null);
    fetch(`/api/ppp?code=${form.countryCode}`)
      .then((r) => r.json())
      .then((data: PppResult) => {
        if (!cancelled) setPpp(data);
      })
      .catch(() => {
        if (!cancelled) setPpp(null);
      });
    return () => {
      cancelled = true;
    };
  }, [form.countryCode]);

  const country = findCountry(form.countryCode)!;

  const result = useMemo(
    () =>
      computeAffordability({
        annualSalary: form.annualSalary,
        age: form.age,
        downPayment: form.downPayment,
        annualRatePct: form.annualRatePct,
        monthlyDebts: form.monthlyDebts,
        termOverrideYears: form.termOverrideYears ?? undefined,
      }),
    [form]
  );

  // You can't meaningfully see results without the two things that drive everything.
  const ready = form.annualSalary > 0 && !!form.countryCode;

  const goToResults = () => { if (ready) setStep(2); };
  const goToExplore = () => { if (ready) setStep(3); };

  // One place that renders any L3 panel by id — used by both the Results step
  // (score) and the Explore step (the grouped panels).
  function renderPanel(id: string) {
    switch (id) {
      case "score":
        return <ResultPanel result={result} country={country} annualSalary={form.annualSalary} ppp={ppp} />;
      case "flow":
        return (
          <MoneyFlowPanel
            country={country}
            result={result}
            annualRatePct={form.annualRatePct}
            downPayment={form.downPayment}
            propertyTaxPct={form.propertyTaxPct}
            insurancePct={form.insurancePct}
          />
        );
      case "live":
        return <LiveDataPanel country={country} />;
      case "household":
        return (
          <HouseholdPanel
            country={country}
            primaryAnnualSalary={form.annualSalary}
            age={form.age}
            downPayment={form.downPayment}
            annualRatePct={form.annualRatePct}
            monthlyDebts={form.monthlyDebts}
            termOverrideYears={form.termOverrideYears}
            incomeMode={form.incomeMode}
            secondAnnualSalary={form.secondAnnualSalary}
            dependents={form.dependents}
            needsCar={form.needsCar}
            cars={form.cars}
            carPaymentEach={form.carPaymentEach}
            carRunningEach={form.carRunningEach}
            onChange={(patch) => setForm((f) => ({ ...f, ...patch }))}
          />
        );
      case "rent-vs-own":
        return (
          <RentVsOwnPanel
            result={result}
            country={country}
            annualSalary={form.annualSalary}
            annualRatePct={form.annualRatePct}
            downPayment={form.downPayment}
            costs={{
              propertyTaxPct: form.propertyTaxPct,
              insurancePct: form.insurancePct,
              maintenancePct: form.maintenancePct,
              monthlyHoa: form.monthlyHoa,
              monthlyUtilities: form.monthlyUtilities,
              rentGrowthPct: form.rentGrowthPct,
              appreciationPct: form.appreciationPct,
            }}
          />
        );
      case "machine":
        return (
          <>
            <div className="mb-6 rounded-2xl border border-black/10 bg-white/70 p-5">
              <label className="block">
                <span className="text-sm font-medium text-ink/90">
                  Years before you sell — {holdingYears}
                </span>
                <input
                  type="range"
                  min={2}
                  max={30}
                  value={holdingYears}
                  onChange={(e) => setHoldingYears(Number(e.target.value))}
                  className="mt-2 w-full"
                />
                <span className="mt-1 block text-[11px] text-ink/55">
                  Assumed price growth ({form.appreciationPct}%/yr) is set in the form&apos;s cost
                  assumptions.
                </span>
              </label>
            </div>
            <MachinePanel
              result={result}
              country={country}
              holdingYears={holdingYears}
              appreciationPct={form.appreciationPct}
            />
          </>
        );
      case "bank":
        return (
          <BankEconomicsPanel
            country={country}
            loan={result.maxLoan}
            loanRatePct={form.annualRatePct}
            termYears={result.mortgageTermYears}
          />
        );
      case "lifetime":
        return (
          <LifetimePanel currentAge={form.age} termYears={result.mortgageTermYears} />
        );
      case "property":
        return (
          <HouseAnalysisPanel
            country={country}
            annualSalary={form.annualSalary}
            annualRatePct={form.annualRatePct}
            downPayment={form.downPayment}
          />
        );
      default:
        return null;
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-5 py-12 sm:px-6 md:py-20">
      <Reveal className="mb-7 md:mb-9" y={20}>
      <header>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-black/10 bg-white px-3 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-ink/70 shadow-sm">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          The housing game
        </span>
        <h1 className="mt-4 text-4xl md:text-[3.25rem] font-semibold leading-[1.02] tracking-tight text-ink">
          Can I afford to live there?
        </h1>
        <p className="mt-4 max-w-xl text-base md:text-lg text-ink/70 leading-relaxed">
          Your salary and a country in — your{" "}
          <span className="font-medium text-ink">affordability score</span>, home tier and{" "}
          <span className="font-medium text-ink">world rank</span> out, then where the money really
          goes. Real numbers: live World Bank data and the actual lender math.
        </p>
      </header>
      </Reveal>

      {/* L1 — the three steps. */}
      <Stepper step={step} ready={ready} onGo={(s) => { if (s === 1 || ready) setStep(s); }} />

      {/* STEP 1 — enter your details. Just the form, focused. */}
      {step === 1 && (
        <Reveal key="s1" className="[&>*]:!mt-0">
          <section className="mx-auto max-w-2xl rounded-2xl border border-black/10 bg-white/70 p-5 sm:p-7">
            <CalculatorForm state={form} onChange={setForm} />
            <button
              onClick={goToResults}
              disabled={!ready}
              className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-opacity disabled:opacity-40"
            >
              See my results →
            </button>
            {!ready && (
              <p className="mt-2 text-center text-[11px] text-ink/50">
                Enter a salary and country to continue.
              </p>
            )}
          </section>
        </Reveal>
      )}

      {/* STEP 2 — your results: the score + the four headline numbers. */}
      {step === 2 && (
        <Reveal key="s2" className="[&>*]:!mt-0">
          <FormSummary form={form} country={country} onEdit={() => setStep(1)} />
          <div className="mt-5">{renderPanel("score")}</div>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-between">
            <button
              onClick={() => setStep(1)}
              className="rounded-xl border border-black/10 bg-white px-5 py-3 text-sm font-medium text-ink/70 transition-colors hover:text-ink"
            >
              ← Edit details
            </button>
            <button
              onClick={goToExplore}
              className="flex items-center justify-center gap-2 rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white shadow-sm"
            >
              Explore where the money goes →
            </button>
          </div>
        </Reveal>
      )}

      {/* STEP 3 — explore: L2 accordion groups, each opening to its L3 panels. */}
      {step === 3 && (
        <Reveal key="s3" className="[&>*]:!mt-0">
          <FormSummary form={form} country={country} onEdit={() => setStep(1)} />
          <div className="mt-5 space-y-3">
            {GROUPS.map((g) => {
              const open = openGroup === g.id;
              const activeInGroup = g.panels.some((p) => p.id === panel);
              return (
                <div key={g.id} className="overflow-hidden rounded-2xl border border-black/10 bg-white/70">
                  <button
                    onClick={() => {
                      setOpenGroup(open ? "" : g.id);
                      if (!open) setPanel(g.panels[0].id);
                    }}
                    className="flex w-full items-center gap-3 px-5 py-4 text-left"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[15px] font-semibold text-ink">{g.label}</span>
                        {activeInGroup && !open && (
                          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                        )}
                      </div>
                      <div className="mt-0.5 text-xs text-ink/55">{g.blurb}</div>
                    </div>
                    <svg
                      width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="1.5"
                      className={`shrink-0 text-ink/40 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
                    >
                      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </button>

                  <div
                    className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
                    style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
                  >
                    <div className="overflow-hidden">
                      <div className="border-t border-black/10 px-4 pb-5 pt-4 sm:px-5">
                        {/* L3 — the panels inside this group, one at a time. */}
                        {g.panels.length > 1 && (
                          <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 no-scrollbar">
                            {g.panels.map((p) => {
                              const on = p.id === panel;
                              return (
                                <button
                                  key={p.id}
                                  onClick={() => setPanel(p.id)}
                                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                                    on ? "bg-ink text-white" : "border border-black/10 bg-white text-ink/65 hover:text-ink"
                                  }`}
                                >
                                  {p.label}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        {open && <div className="[&>*]:!mt-0">{renderPanel(panel)}</div>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <button
            onClick={() => setStep(2)}
            className="mt-6 rounded-xl border border-black/10 bg-white px-5 py-3 text-sm font-medium text-ink/70 transition-colors hover:text-ink"
          >
            ← Back to results
          </button>
        </Reveal>
      )}

      <footer className="mt-16 border-t border-black/10 pt-6 text-xs leading-relaxed text-ink/55">
        <p>
          Method: the standard Fannie Mae / CFPB{" "}
          <span className="text-ink/70">28/36 debt-to-income rule</span>, with the maximum loan
          solved from the mortgage amortization formula. PPP conversion factors are fetched live from
          the{" "}
          <a
            href="https://data.worldbank.org/indicator/PA.NUS.PPP"
            className="text-accent hover:underline"
            target="_blank"
            rel="noreferrer"
          >
            World Bank
          </a>{" "}
          (indicator PA.NUS.PPP). Typical home price-to-income ratios are indicative figures from
          Numbeo, 2025. This is an educational estimate, not financial advice or a loan offer.
        </p>
        <p className="mt-4 text-ink/50">
          Built by{" "}
          <a
            href="https://www.sinhaankur.com"
            target="_blank"
            rel="noreferrer"
            className="text-accent hover:underline"
          >
            sinhaankur
          </a>
          .
        </p>
      </footer>
    </main>
  );
}

// L1 — the three-step progress bar. Steps 2 & 3 are locked until the form is ready.
function Stepper({
  step,
  ready,
  onGo,
}: {
  step: Step;
  ready: boolean;
  onGo: (s: Step) => void;
}) {
  const steps: { n: Step; label: string }[] = [
    { n: 1, label: "Your details" },
    { n: 2, label: "Your results" },
    { n: 3, label: "Explore" },
  ];
  return (
    <div className="mb-6 flex items-center gap-2 sm:gap-3">
      {steps.map((s, i) => {
        const done = step > s.n;
        const current = step === s.n;
        const locked = s.n > 1 && !ready;
        return (
          <div key={s.n} className="flex min-w-0 flex-1 items-center gap-2 sm:gap-3">
            <button
              onClick={() => onGo(s.n)}
              disabled={locked}
              className={`flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                current
                  ? "border-accent bg-accent/10"
                  : done
                  ? "border-black/10 bg-white hover:bg-black/[0.03]"
                  : "border-black/10 bg-white/50"
              } ${locked ? "cursor-not-allowed opacity-50" : ""}`}
            >
              <span
                className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-bold ${
                  current || done ? "bg-accent text-white" : "bg-black/10 text-ink/50"
                }`}
              >
                {done ? "✓" : s.n}
              </span>
              <span
                className={`min-w-0 truncate text-xs font-medium sm:text-sm ${
                  current ? "text-ink" : "text-ink/60"
                }`}
              >
                {s.label}
              </span>
            </button>
            {i < steps.length - 1 && <span className="hidden text-ink/25 sm:inline">→</span>}
          </div>
        );
      })}
    </div>
  );
}

// A one-line summary of the inputs, with an edit shortcut — shown on steps 2 & 3 so
// the user always knows what the numbers are based on without going back.
function FormSummary({
  form,
  country,
  onEdit,
}: {
  form: FormState;
  country: ReturnType<typeof findCountry>;
  onEdit: () => void;
}) {
  if (!country) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-black/10 bg-white/60 px-4 py-2.5 text-xs text-ink/70">
      <span className="font-medium text-ink">{country.name}</span>
      <span className="text-ink/30">·</span>
      <span>
        {country.symbol}
        {form.annualSalary.toLocaleString("en-US")}/yr
      </span>
      <span className="text-ink/30">·</span>
      <span>age {form.age}</span>
      <span className="text-ink/30">·</span>
      <span>{form.annualRatePct}% rate</span>
      <button
        onClick={onEdit}
        className="ml-auto font-medium text-accent hover:underline"
      >
        Edit
      </button>
    </div>
  );
}
