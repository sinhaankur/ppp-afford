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
import { PppResult, convertByPpp } from "@/lib/ppp";
import { compareRelocation } from "@/lib/relocation";
import { RelocationBanner } from "@/components/relocation-banner";
import { Reveal } from "@/components/reveal";
import { LiveDataPanel } from "@/components/live-data-panel";
import { MoneyFlowPanel } from "@/components/money-flow-panel";
import { BankEconomicsPanel } from "@/components/bank-economics-panel";
import { LifetimePanel } from "@/components/lifetime-panel";

// The household panel shows and edits money in DESTINATION currency, but the form
// stores everything in HOME currency. This converts the money fields in a patch
// back to home currency before they're stored, so nothing drifts.
const DEST_MONEY_FIELDS: (keyof FormState)[] = ["secondAnnualSalary", "carPaymentEach", "carRunningEach"];
function moneyBackToHome(
  patch: Partial<FormState>,
  homeFactor: number,
  destFactor: number
): Partial<FormState> {
  if (destFactor <= 0) return patch;
  const out: Partial<FormState> = { ...patch };
  for (const k of DEST_MONEY_FIELDS) {
    if (typeof out[k] === "number") {
      // dest → intl$ → home
      (out as Record<string, number>)[k] = convertByPpp(out[k] as number, destFactor, homeFactor);
    }
  }
  return out;
}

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
  const [ppp, setPpp] = useState<PppResult | null>(null); // destination
  const [homePpp, setHomePpp] = useState<PppResult | null>(null); // where you earn now
  const [holdingYears, setHoldingYears] = useState(7);
  const [step, setStep] = useState<Step>(1);
  // Step 3 starts with all groups collapsed — the user picks what to explore (the
  // score already lives in step 2, so nothing is shown twice).
  const [openGroup, setOpenGroup] = useState<string>("");
  const [panel, setPanel] = useState("flow");

  // Fetch live PPP whenever the destination changes.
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

  // Fetch live PPP for the home country too — the conversion needs both factors.
  useEffect(() => {
    let cancelled = false;
    setHomePpp(null);
    fetch(`/api/ppp?code=${form.homeCountryCode}`)
      .then((r) => r.json())
      .then((data: PppResult) => {
        if (!cancelled) setHomePpp(data);
      })
      .catch(() => {
        if (!cancelled) setHomePpp(null);
      });
    return () => {
      cancelled = true;
    };
  }, [form.homeCountryCode]);

  const country = findCountry(form.countryCode)!; // destination
  const home = findCountry(form.homeCountryCode)!; // where you earn now

  // The PPP factors (live when available, bundled fallback otherwise).
  const homeFactor = homePpp?.factor ?? home.pppFallback;
  const destFactor = ppp?.factor ?? country.pppFallback;

  // Everything the user typed is in HOME currency. Convert salary, down payment and
  // debts into DESTINATION-local money so the whole engine runs in one currency —
  // the one you'd actually earn and spend after the move. PPP holds real buying power.
  const destSalary = convertByPpp(form.annualSalary, homeFactor, destFactor);
  const destDownPayment = convertByPpp(form.downPayment, homeFactor, destFactor);
  const destMonthlyDebts = convertByPpp(form.monthlyDebts, homeFactor, destFactor);

  const result = useMemo(
    () =>
      computeAffordability({
        annualSalary: destSalary,
        age: form.age,
        downPayment: destDownPayment,
        annualRatePct: form.annualRatePct,
        monthlyDebts: destMonthlyDebts,
        termOverrideYears: form.termOverrideYears ?? undefined,
      }),
    [destSalary, destDownPayment, destMonthlyDebts, form.age, form.annualRatePct, form.termOverrideYears]
  );

  // The relocation comparison (PPP + settling verdict), in both currencies.
  const reloc = compareRelocation(form.annualSalary, home, country, homeFactor, destFactor);

  // You can't meaningfully see results without the things that drive everything.
  const ready = form.annualSalary > 0 && !!form.countryCode && !!form.homeCountryCode;

  const goToResults = () => { if (ready) setStep(2); };
  const goToExplore = () => { if (ready) setStep(3); };

  // One place that renders any L3 panel by id — used by both the Results step
  // (score) and the Explore step (the grouped panels).
  function renderPanel(id: string) {
    switch (id) {
      case "score":
        return <ResultPanel result={result} country={country} annualSalary={destSalary} ppp={ppp} />;
      case "flow":
        return (
          <MoneyFlowPanel
            country={country}
            result={result}
            annualRatePct={form.annualRatePct}
            downPayment={destDownPayment}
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
            primaryAnnualSalary={destSalary}
            age={form.age}
            downPayment={destDownPayment}
            annualRatePct={form.annualRatePct}
            monthlyDebts={destMonthlyDebts}
            termOverrideYears={form.termOverrideYears}
            incomeMode={form.incomeMode}
            secondAnnualSalary={convertByPpp(form.secondAnnualSalary, homeFactor, destFactor)}
            dependents={form.dependents}
            needsCar={form.needsCar}
            cars={form.cars}
            carPaymentEach={convertByPpp(form.carPaymentEach, homeFactor, destFactor)}
            carRunningEach={convertByPpp(form.carRunningEach, homeFactor, destFactor)}
            onChange={(patch) => setForm((f) => ({ ...f, ...moneyBackToHome(patch, homeFactor, destFactor) }))}
          />
        );
      case "rent-vs-own":
        return (
          <RentVsOwnPanel
            result={result}
            country={country}
            annualSalary={destSalary}
            annualRatePct={form.annualRatePct}
            downPayment={destDownPayment}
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
            annualSalary={destSalary}
            annualRatePct={form.annualRatePct}
            downPayment={destDownPayment}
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
          Relocation affordability
        </span>
        <h1 className="mt-4 text-4xl md:text-[3.25rem] font-semibold leading-[1.02] tracking-tight text-ink">
          If I move there, can I still afford a home?
        </h1>
        <p className="mt-4 max-w-xl text-base md:text-lg text-ink/70 leading-relaxed">
          Tell us what you earn and where you&apos;d move. We carry your pay across using{" "}
          <span className="font-medium text-ink">purchasing power</span> — what the same life
          actually costs there, not the exchange rate — and show whether{" "}
          <span className="font-medium text-ink">settling down</span> is tighter or easier than at
          home. Real numbers: live World Bank data and the actual lender math.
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
                Enter your salary, your home country and where you&apos;re moving to continue.
              </p>
            )}
          </section>
          <HowThisWorks />
        </Reveal>
      )}

      {/* STEP 2 — your results: the score + the four headline numbers. */}
      {step === 2 && (
        <Reveal key="s2" className="[&>*]:!mt-0">
          <FormSummary form={form} home={home} country={country} onEdit={() => setStep(1)} />
          <div className="mt-5">
            <RelocationBanner
              home={home}
              dest={country}
              reloc={reloc}
              homeSalary={form.annualSalary}
              homeLive={!!homePpp?.live}
              destLive={!!ppp?.live}
            />
          </div>
          <div className="mt-6">
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-ink/55">
              The numbers, once you&apos;ve arrived
            </h2>
            {renderPanel("score")}
          </div>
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
          <FormSummary form={form} home={home} country={country} onEdit={() => setStep(1)} />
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
          Method: your salary is carried across borders by{" "}
          <span className="text-ink/70">purchasing power parity (PPP)</span> — holding real buying
          power constant, not the market exchange rate. Affordability then uses the standard Fannie
          Mae / CFPB <span className="text-ink/70">28/36 debt-to-income rule</span>, with the maximum
          loan solved from the mortgage amortization formula. PPP conversion factors are fetched live
          from the{" "}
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
    { n: 1, label: "Your move" },
    { n: 2, label: "The verdict" },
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
// the user always knows what the numbers are based on without going back. The salary
// is shown in the HOME currency (that's what the user typed).
function FormSummary({
  form,
  home,
  country,
  onEdit,
}: {
  form: FormState;
  home: ReturnType<typeof findCountry>;
  country: ReturnType<typeof findCountry>;
  onEdit: () => void;
}) {
  if (!country || !home) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-black/10 bg-white/60 px-4 py-2.5 text-xs text-ink/70">
      <span className="font-medium text-ink">{home.name}</span>
      <span className="text-accent">→</span>
      <span className="font-medium text-ink">{country.name}</span>
      <span className="text-ink/30">·</span>
      <span>
        {home.symbol}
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

// A plain-language "how this works" explainer, shown under the form so a first-time
// visitor understands the three ideas before they even hit calculate.
function HowThisWorks() {
  const steps = [
    {
      n: "1",
      title: "We carry your pay across by purchasing power",
      body: "Not the exchange rate — PPP. A salary that feels comfortable in one country might barely stretch in another once rent, food and bills are priced in. We use the World Bank's live PPP factors so the number means the same thing everywhere.",
    },
    {
      n: "2",
      title: "We run the real lender math",
      body: "The 28/36 rule banks actually use: your home payment can't top 28% of gross income, and all your debts together can't top 36%. From that ceiling we solve the biggest loan — and home — you'd qualify for there.",
    },
    {
      n: "3",
      title: "We tell you if settling down is tighter or easier",
      body: "A typical home costs a different slice of a local life in every country. We compare that slice at home vs. your destination, so you can see whether owning there is within easier reach — or a harder climb than where you are now.",
    },
  ];
  return (
    <section className="mt-8 rounded-2xl border border-black/10 bg-white/60 p-5 sm:p-7">
      <h2 className="text-sm font-semibold uppercase tracking-wider text-ink/55">How this works</h2>
      <div className="mt-4 grid gap-5 sm:grid-cols-3">
        {steps.map((s) => (
          <div key={s.n}>
            <span className="grid h-7 w-7 place-items-center rounded-full bg-accent/10 text-xs font-bold text-accent">
              {s.n}
            </span>
            <h3 className="mt-3 text-sm font-semibold text-ink">{s.title}</h3>
            <p className="mt-1 text-xs leading-relaxed text-ink/65">{s.body}</p>
          </div>
        ))}
      </div>
      <p className="mt-5 border-t border-black/10 pt-4 text-[11px] leading-relaxed text-ink/50">
        An educational estimate, not financial advice or a loan offer. PPP and the lender rule are
        about <span className="text-ink/70">living there</span> — if you&apos;re buying purely as an
        investment, your own rental yield and tax situation matter more than the affordability score.
      </p>
    </section>
  );
}
