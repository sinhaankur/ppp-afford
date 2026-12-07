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
import { SectionNav } from "@/components/section-nav";
import { LiveDataPanel } from "@/components/live-data-panel";
import { MoneyFlowPanel } from "@/components/money-flow-panel";
import { BankEconomicsPanel } from "@/components/bank-economics-panel";

const NAV = [
  { id: "score", label: "Your score" },
  { id: "flow", label: "How it connects" },
  { id: "live", label: "Country, live" },
  { id: "household", label: "Who lives here" },
  { id: "rent-vs-own", label: "Rent vs own" },
  { id: "machine", label: "The machine" },
  { id: "bank", label: "How the bank earns" },
  { id: "property", label: "A specific home" },
];

export default function Home() {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [ppp, setPpp] = useState<PppResult | null>(null);
  const [holdingYears, setHoldingYears] = useState(7);
  const [tab, setTab] = useState("score");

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

  return (
    <main className="mx-auto max-w-6xl px-5 py-12 sm:px-6 md:py-20">
      <Reveal className="mb-10 md:mb-14" y={20}>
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
        <div className="mt-5 flex items-center gap-2.5 font-mono text-[10px] uppercase tracking-wider">
          <span className="rounded-md bg-white px-2 py-1 text-ink/70 shadow-sm">Salary</span>
          <span className="text-accent">→</span>
          <span className="rounded-md bg-white px-2 py-1 text-ink/70 shadow-sm">Score</span>
          <span className="text-accent">→</span>
          <span className="rounded-md bg-white px-2 py-1 text-ink/70 shadow-sm">The machine</span>
        </div>
      </header>
      </Reveal>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,420px)_1fr] gap-6 lg:gap-10">
        <section className="lg:sticky lg:top-12 h-fit rounded-2xl bg-white/70 border border-black/10 p-5 sm:p-6">
          <CalculatorForm state={form} onChange={setForm} />
        </section>

        <section>
          <SectionNav sections={NAV} active={tab} onChange={setTab} />

          {/* One panel at a time — the nav is a tab switcher, not an endless scroll.
              The wrapper strips each panel's own leading top margin (they were written
              to stack) so there's no gap under the tab bar. */}
          <Reveal key={tab} id={tab} className="[&>*]:!mt-0">
            {tab === "score" && (
              <ResultPanel
                result={result}
                country={country}
                annualSalary={form.annualSalary}
                ppp={ppp}
              />
            )}

            {tab === "flow" && (
              <MoneyFlowPanel
                country={country}
                result={result}
                annualRatePct={form.annualRatePct}
                downPayment={form.downPayment}
                propertyTaxPct={form.propertyTaxPct}
                insurancePct={form.insurancePct}
              />
            )}

            {tab === "live" && <LiveDataPanel country={country} />}

            {tab === "household" && (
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
            )}

            {tab === "rent-vs-own" && (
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
            )}

            {tab === "machine" && (
              <>
                {/* Holding-period control for the machine view. */}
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
            )}

            {tab === "bank" && (
              <BankEconomicsPanel
                country={country}
                loan={result.maxLoan}
                loanRatePct={form.annualRatePct}
                termYears={result.mortgageTermYears}
              />
            )}

            {tab === "property" && (
              <HouseAnalysisPanel
                country={country}
                annualSalary={form.annualSalary}
                annualRatePct={form.annualRatePct}
                downPayment={form.downPayment}
              />
            )}
          </Reveal>
        </section>
      </div>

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
