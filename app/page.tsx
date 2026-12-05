"use client";

import { useEffect, useMemo, useState } from "react";
import { CalculatorForm, FormState, defaultForm } from "@/components/calculator-form";
import { ResultPanel } from "@/components/result-panel";
import { computeAffordability } from "@/lib/affordability";
import { findCountry } from "@/lib/countries";
import { PppResult } from "@/lib/ppp";

export default function Home() {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [ppp, setPpp] = useState<PppResult | null>(null);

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
      }),
    [form]
  );

  return (
    <main className="mx-auto max-w-5xl px-6 py-12 md:py-20">
      <header className="mb-10 md:mb-14">
        <div className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
          Housing · Rent · PPP
        </div>
        <h1 className="mt-3 text-4xl md:text-5xl font-semibold leading-[1.05] tracking-tight">
          Can I afford to live there?
        </h1>
        <p className="mt-4 max-w-2xl text-base md:text-lg text-paper/70 leading-relaxed">
          Your salary and a country. We show the home you could buy and the rent you could
          comfortably carry — adjusted for purchasing power so the numbers mean the same thing
          everywhere. And we show you where the money really goes.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,380px)_1fr] gap-8 lg:gap-12">
        <section className="lg:sticky lg:top-12 h-fit rounded-2xl bg-white/[0.03] border border-white/10 p-6">
          <CalculatorForm state={form} onChange={setForm} />
        </section>

        <section>
          <ResultPanel
            result={result}
            country={country}
            annualSalary={form.annualSalary}
            ppp={ppp}
          />
        </section>
      </div>

      <footer className="mt-16 border-t border-white/10 pt-6 text-xs leading-relaxed text-muted">
        <p>
          Method: the standard Fannie Mae / CFPB{" "}
          <span className="text-paper/70">28/36 debt-to-income rule</span>, with the maximum loan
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
      </footer>
    </main>
  );
}
