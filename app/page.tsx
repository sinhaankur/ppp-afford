"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CalculatorForm, FormState, defaultForm, destCodeFor } from "@/components/calculator-form";
import { ResultPanel } from "@/components/result-panel";
import { MachinePanel } from "@/components/machine-panel";
import { RentVsOwnPanel } from "@/components/rent-vs-own-panel";
import { HouseAnalysisPanel } from "@/components/house-analysis-panel";
import { affordabilityScore, computeAffordability } from "@/lib/affordability";
import { findCountry } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { PppResult, convertByPpp } from "@/lib/ppp";
import { levelFor } from "@/lib/levels";
import { compareRelocation, compareStayVsMove } from "@/lib/relocation";
import { StayVsMovePanel } from "@/components/stay-vs-move-panel";
import { LiveDataPanel } from "@/components/live-data-panel";
import { MarketsPanel } from "@/components/markets-panel";
import { WorkPanel } from "@/components/work-panel";
import { MoneyFlowPanel } from "@/components/money-flow-panel";
import { HouseholdPanel } from "@/components/household-panel";
import { BankEconomicsPanel } from "@/components/bank-economics-panel";
import { LifetimePanel } from "@/components/lifetime-panel";
import { RelocationBanner } from "@/components/relocation-banner";
import { GameStepper, Step } from "@/components/game-stepper";
import { LiveEstimate } from "@/components/live-estimate";
import { FormSummary } from "@/components/form-summary";
import { ExploreChips, ExploreSidebar, PanelPager } from "@/components/explore-nav";
import { HomeIcon } from "@/components/icons";

const ease = [0.16, 1, 0.3, 1] as const;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true
  );
}

export default function Home() {
  const [form, setForm] = useState<FormState>(defaultForm);
  const [pppHome, setPppHome] = useState<PppResult | null>(null);
  const [pppDest, setPppDest] = useState<PppResult | null>(null);
  const [holdingYears, setHoldingYears] = useState(7);
  const [step, setStep] = useState<Step>(1);
  // Explore opens on the money hub — the map before the deep dives.
  const [panel, setPanel] = useState("flow");
  const exploreRef = useRef<HTMLDivElement>(null);
  const panelMounted = useRef(false);

  const home = findCountry(form.homeCountryCode) ?? findCountry("CA")!;
  const dest = findCountry(destCodeFor(form)) ?? home;
  const staying = home.code === dest.code;

  // Fetch live PPP for both ends of the move whenever either country changes.
  useEffect(() => {
    let cancelled = false;
    setPppHome(null);
    setPppDest(null);
    const load = (code: string) =>
      fetch(`/api/ppp?code=${code}`)
        .then((r) => r.json())
        .then((d: PppResult) => d)
        .catch(() => null);

    if (home.code === dest.code) {
      load(home.code).then((d) => {
        if (cancelled) return;
        setPppHome(d);
        setPppDest(d);
      });
    } else {
      Promise.all([load(home.code), load(dest.code)]).then(([h, d]) => {
        if (cancelled) return;
        setPppHome(h);
        setPppDest(d);
      });
    }
    return () => {
      cancelled = true;
    };
  }, [home.code, dest.code]);

  // A step change is a page change: start the new step from its top.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [step]);

  // Picking another topic while reading further down brings the new panel to
  // the top instead of leaving the reader mid-scroll of a shorter/different one.
  useEffect(() => {
    if (!panelMounted.current) {
      panelMounted.current = true;
      return;
    }
    const el = exploreRef.current;
    if (!el) return;
    if (el.getBoundingClientRect().top < -16) {
      el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
    }
  }, [panel]);

  const homeFactor = pppHome?.factor ?? home.pppFallback;
  const destFactor = pppDest?.factor ?? dest.pppFallback;

  // Everything downstream is priced where you land: the salary, the savings and
  // the debts are all converted at purchasing-power parity first.
  const destSalary = convertByPpp(form.annualSalary, homeFactor, destFactor);
  const destDownPayment = convertByPpp(form.downPayment, homeFactor, destFactor);
  const destDebts = convertByPpp(form.monthlyDebts, homeFactor, destFactor);
  const destSecondSalary = convertByPpp(form.secondAnnualSalary, homeFactor, destFactor);
  const destCarPayment = convertByPpp(form.carPaymentEach, homeFactor, destFactor);
  const destCarRunning = convertByPpp(form.carRunningEach, homeFactor, destFactor);

  const reloc = useMemo(
    () => compareRelocation(form.annualSalary, home, dest, homeFactor, destFactor),
    [form.annualSalary, home, dest, homeFactor, destFactor]
  );

  // Stay-and-buy vs. move-and-buy, side by side (only meaningful when moving).
  const stayVsMove = useMemo(
    () =>
      compareStayVsMove(
        form.annualSalary,
        form.downPayment,
        form.monthlyDebts,
        form.age,
        home,
        dest,
        homeFactor,
        destFactor,
        form.termOverrideYears ?? undefined
      ),
    [
      form.annualSalary,
      form.downPayment,
      form.monthlyDebts,
      form.age,
      form.termOverrideYears,
      home,
      dest,
      homeFactor,
      destFactor,
    ]
  );

  const result = useMemo(
    () =>
      computeAffordability({
        annualSalary: destSalary,
        age: form.age,
        downPayment: destDownPayment,
        annualRatePct: form.annualRatePct,
        monthlyDebts: destDebts,
        termOverrideYears: form.termOverrideYears ?? undefined,
      }),
    [destSalary, destDownPayment, destDebts, form.age, form.annualRatePct, form.termOverrideYears]
  );

  const { score, grade } = useMemo(
    () => affordabilityScore(result, dest, destSalary),
    [result, dest, destSalary]
  );
  const level = levelFor(score);

  // You can't meaningfully see results without a salary to convert.
  const ready = form.annualSalary > 0 && !!form.homeCountryCode && !!dest.code;

  const goToResults = () => {
    if (ready) setStep(2);
  };
  const goToExplore = () => {
    if (ready) setStep(3);
  };

  // A household edit arrives priced in the destination — store it back in home money.
  function applyHouseholdPatch(patch: Partial<Record<string, number | boolean | string>>) {
    const back = (v: number) => Math.round(convertByPpp(v, destFactor, homeFactor));
    setForm((f) => {
      const next: FormState = { ...f, ...(patch as Partial<FormState>) };
      if (typeof patch.secondAnnualSalary === "number") next.secondAnnualSalary = back(patch.secondAnnualSalary);
      if (typeof patch.carPaymentEach === "number") next.carPaymentEach = back(patch.carPaymentEach);
      if (typeof patch.carRunningEach === "number") next.carRunningEach = back(patch.carRunningEach);
      return next;
    });
  }

  // One place that renders any panel by id — used by the Results step (score)
  // and the Explore step (the topics).
  function renderPanel(id: string) {
    switch (id) {
      case "score":
        return (
          <ResultPanel
            result={result}
            country={dest}
            annualSalary={destSalary}
            ppp={pppDest}
          />
        );
      case "flow":
        return (
          <MoneyFlowPanel
            country={dest}
            result={result}
            annualRatePct={form.annualRatePct}
            downPayment={destDownPayment}
            propertyTaxPct={form.propertyTaxPct}
            insurancePct={form.insurancePct}
          />
        );
      case "markets":
        return <MarketsPanel home={home} dest={dest} />;
      case "work":
        return <WorkPanel home={home} dest={dest} />;
      case "live":
        return <LiveDataPanel country={dest} />;
      case "household":
        return (
          <HouseholdPanel
            country={dest}
            primaryAnnualSalary={destSalary}
            age={form.age}
            downPayment={destDownPayment}
            annualRatePct={form.annualRatePct}
            monthlyDebts={destDebts}
            termOverrideYears={form.termOverrideYears}
            incomeMode={form.incomeMode}
            secondAnnualSalary={destSecondSalary}
            dependents={form.dependents}
            needsCar={form.needsCar}
            cars={form.cars}
            carPaymentEach={destCarPayment}
            carRunningEach={destCarRunning}
            onChange={applyHouseholdPatch}
          />
        );
      case "rent-vs-own":
        return (
          <RentVsOwnPanel
            result={result}
            country={dest}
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
            <div className="mb-5 rounded-2xl border border-ink/10 bg-sheet/85 p-5">
              <label htmlFor="holding-years" className="block">
                <span className="flex items-center justify-between gap-3">
                  <span className="text-[13px] font-medium text-ink sm:text-sm">
                    Years before you sell
                  </span>
                  <span className="inline-flex h-6 min-w-[3.5rem] items-center justify-center rounded-md border border-ink/10 bg-white/80 px-2 font-mono text-[11px] font-medium tabular-nums text-ink">
                    {holdingYears} yrs
                  </span>
                </span>
                <input
                  id="holding-years"
                  type="range"
                  min={2}
                  max={30}
                  value={holdingYears}
                  onChange={(e) => setHoldingYears(Number(e.target.value))}
                  className="mt-3 w-full"
                />
                <span className="mt-2 block text-[11px] leading-relaxed text-ink/65">
                  Price growth ({form.appreciationPct}%/yr) comes from the form&apos;s cost
                  assumptions.
                </span>
              </label>
            </div>
            <MachinePanel
              result={result}
              country={dest}
              holdingYears={holdingYears}
              appreciationPct={form.appreciationPct}
            />
          </>
        );
      case "bank":
        return (
          <BankEconomicsPanel
            country={dest}
            loan={result.maxLoan}
            loanRatePct={form.annualRatePct}
            termYears={result.mortgageTermYears}
          />
        );
      case "lifetime":
        return <LifetimePanel currentAge={form.age} termYears={result.mortgageTermYears} />;
      case "property":
        return (
          <HouseAnalysisPanel
            country={dest}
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
    <main
      className={`board mx-auto my-3 w-[calc(100%-1.5rem)] max-w-6xl rounded-[26px] bg-paper px-5 pt-5 sm:my-6 sm:rounded-[32px] sm:px-8 sm:pt-7 md:px-10 md:pt-8 ${
        step === 1 ? "pb-32 lg:pb-12" : "pb-10 sm:pb-12"
      }`}
    >
      {/* The table nameplate. */}
      <header className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-felt text-gold shadow-[0_6px_14px_-6px_rgba(11,42,33,0.9)]"
          >
            <HomeIcon size={17} />
          </span>
          <span className="font-display text-[1.1rem] font-semibold leading-none tracking-[-0.01em] text-ink">
            The Housing Game
          </span>
        </div>
        <span className="hidden items-center gap-2 font-mono text-[10px] uppercase tracking-[0.18em] text-ink/60 sm:flex">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-gold" />
          Live World Bank PPP · 28/36 lender math
        </span>
      </header>

      {/* STEP 1 hero — the title card. Steps 2–3 collapse it to keep results high. */}
      {step === 1 ? (
        <section className="pb-1 pt-8 md:pt-12">
          <p className="font-mono text-[10px] uppercase tracking-[0.24em] text-accent">
            Relocation affordability · no sign-up · takes a minute
          </p>
          <h1 className="mt-4 max-w-[16ch] font-display text-[2.6rem] font-extrabold leading-[0.9] tracking-[-0.045em] text-ink sm:text-[3.5rem] lg:text-[4.25rem]">
            If I move there, can I still <span className="text-accent">afford</span> a home?
          </h1>
          <p className="mt-5 max-w-2xl text-[15px] leading-relaxed text-ink/75 sm:text-[17px]">
            Tell the game what you earn where you live and where you&apos;re headed — or that
            you&apos;re staying put. It converts your salary at{" "}
            <span className="font-medium text-ink">live purchasing-power parity</span>, prices a home
            and a rent where you land, and says whether settling down there is easier or tighter
            than at home.
          </p>
        </section>
      ) : (
        <h1 className="sr-only">
          If I move there, can I still afford a home? — {step === 2 ? "your results" : "explore the numbers"}
        </h1>
      )}

      <GameStepper step={step} ready={ready} onGo={setStep} />

      {/* STEP 1 — the form, with a running score card on the felt. */}
      {step === 1 && (
        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_336px] lg:items-start">
          <section className="rounded-2xl border border-ink/10 bg-sheet/85 p-5 sm:p-7">
            <CalculatorForm state={form} onChange={setForm} />
          </section>

          <LiveEstimate
            country={dest}
            result={result}
            annualSalary={destSalary}
            ready={ready}
            onSeeResults={goToResults}
            note={
              staying
                ? `Priced in ${home.currency}, where you already live.`
                : `${formatMoney(form.annualSalary, home.currency)} at home feels like ${formatMoney(
                    reloc.equivalentDestSalary,
                    dest.currency
                  )} in ${dest.name} — purchasing-power parity, not an exchange rate.`
            }
          />
        </div>
      )}

      {/* STEP 2 — the verdict, then the four numbers and your tier. */}
      {step === 2 && (
        <div className="mt-5">
          <FormSummary form={form} onEdit={() => setStep(1)} />
          <div className="mt-4">
            <RelocationBanner
              home={home}
              dest={dest}
              reloc={reloc}
              homeSalary={form.annualSalary}
              homeLive={pppHome?.live ?? false}
              destLive={pppDest?.live ?? false}
              stay={staying}
            />
          </div>

          {!staying && (
            <div className="mt-4">
              <StayVsMovePanel cmp={stayVsMove} />
            </div>
          )}

          <h2 className="mt-9 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.025em] text-ink sm:text-[2rem]">
            {staying ? "The numbers, where you live" : "The numbers, once you've arrived"}
          </h2>
          <p className="mt-2 max-w-2xl text-[13px] leading-relaxed text-ink/70">
            {staying
              ? "Everything below is in your own currency, using the usual lender math."
              : `Everything below is priced in ${dest.name}: your salary converted at PPP, and ${dest.name}'s typical mortgage rate, property tax and home prices.`}
          </p>

          <div className="mt-5">
            <ResultPanel
              result={result}
              country={dest}
              annualSalary={destSalary}
              ppp={pppDest}
              actions={
                <div className="flex flex-col-reverse items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="text-sm font-medium text-ink/70 underline decoration-ink/25 underline-offset-4 transition-colors hover:text-ink"
                  >
                    ← Edit details
                  </button>
                  <button
                    type="button"
                    onClick={goToExplore}
                    className="group inline-flex items-center justify-center gap-2 rounded-full bg-accent px-6 py-3.5 text-sm font-semibold text-sheet shadow-[0_16px_32px_-16px_rgba(190,58,43,0.95)] transition-all duration-200 ease-house hover:-translate-y-0.5 hover:bg-[#a93225]"
                  >
                    Explore where the money goes
                    <span
                      aria-hidden="true"
                      className="transition-transform duration-200 group-hover:translate-x-0.5"
                    >
                      →
                    </span>
                  </button>
                </div>
              }
            />
          </div>
        </div>
      )}

      {/* STEP 3 — browse the topics through a sticky table of contents. */}
      {step === 3 && (
        <div className="mt-5">
          <FormSummary form={form} onEdit={() => setStep(1)} />

          <div className="mt-5 lg:hidden">
            <ExploreChips active={panel} onPick={setPanel} />
          </div>

          <div
            ref={exploreRef}
            className="mt-5 grid scroll-mt-4 gap-6 lg:grid-cols-[236px_minmax(0,1fr)] lg:items-start"
          >
            <ExploreSidebar active={panel} onPick={setPanel} onBack={() => setStep(2)} />

            <div className="min-w-0">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={panel}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2, ease }}
                  className="[&>*]:!mt-0"
                >
                  {renderPanel(panel)}
                </motion.div>
              </AnimatePresence>

              <PanelPager active={panel} onPick={setPanel} onBack={() => setStep(2)} />
            </div>
          </div>
        </div>
      )}

      <footer className="mt-14 border-t border-ink/10 pt-6 text-[11px] leading-relaxed text-ink/65">
        <p>
          Method: the standard Fannie Mae / CFPB{" "}
          <span className="font-medium text-ink/80">28/36 debt-to-income rule</span>, with the maximum
          loan solved from the mortgage amortization formula. Salaries are converted between
          countries with purchasing-power parity factors from the{" "}
          <a
            href="https://data.worldbank.org/indicator/PA.NUS.PPP"
            className="font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
            target="_blank"
            rel="noreferrer"
          >
            World Bank
          </a>{" "}
          (indicator PA.NUS.PPP), and the market panel reads the same open API&apos;s jobs, growth
          and price indicators. Typical home price-to-income ratios are indicative figures from
          Numbeo, 2025. This is an educational estimate, not financial advice or a loan offer.
        </p>
        <p className="mt-4 text-ink/60">
          Built by{" "}
          <a
            href="https://www.sinhaankur.com"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
          >
            sinhaankur
          </a>
          .
        </p>
      </footer>

      {/* Mobile HUD — the live card, always within thumb reach on step 1. */}
      {step === 1 && (
        <div className="fixed inset-x-3 bottom-3 z-40 lg:hidden">
          <div className="flex items-center gap-3 rounded-2xl bg-felt px-4 py-3 text-paper shadow-[0_20px_40px_-14px_rgba(4,20,15,0.95)] ring-1 ring-white/15">
            <span
              aria-hidden="true"
              className="grid h-11 w-11 shrink-0 place-items-center rounded-full border-2 border-gold font-display text-lg font-semibold tabular-nums text-gold"
            >
              {score}
            </span>
            <div className="min-w-0 flex-1">
              <div className="font-mono text-[9px] uppercase tracking-[0.18em] text-gold">
                Level {level.level} · {level.word}
              </div>
              <div className="mt-0.5 truncate text-[12px] text-paper/80">
                {ready
                  ? `${formatMoney(result.maxHomePrice, dest.currency)} home · ${formatMoney(
                      result.comfortableMonthlyRent,
                      dest.currency
                    )}/mo rent`
                  : "Add a salary to deal the cards"}
              </div>
            </div>
            <button
              type="button"
              onClick={goToResults}
              disabled={!ready}
              aria-label={
                ready
                  ? `See my result: score ${score}, grade ${grade}`
                  : "See my result — add a salary first"
              }
              className="shrink-0 rounded-full bg-gold px-4 py-2.5 text-[13px] font-semibold text-felt disabled:cursor-not-allowed disabled:opacity-40"
            >
              See result →
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
