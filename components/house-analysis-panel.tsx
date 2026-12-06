"use client";

// House Analysis — the "paste a listing, understand everything" view.
//
// You open HouseSigma / Zillow / Realtor.ca yourself, copy a real listing's numbers
// in here, pick rent or buy, and every factor is drilled down: the bank's cut, the
// tax-vs-risk mismatch, insurance, maintenance, commute (with the TIME it costs),
// and a forward projection. Mobile-first: everything stacks into cards, no wide
// tables, each factor expandable.

import { useMemo, useState } from "react";
import { Country } from "@/lib/countries";
import { formatMoney } from "@/lib/format";
import { CrimeLevel, CRIME_LABELS } from "@/lib/cost-pressures";
import {
  computeHouseAnalysis,
  HouseAnalysisInput,
  Mode,
  Factor,
  Residency,
  SOURCES,
} from "@/lib/house-analysis";
import type { SVGProps } from "react";
import {
  BankIcon,
  ScalesIcon,
  ShieldIcon,
  WrenchIcon,
  BuildingIcon,
  BoltIcon,
  CrimeIcon,
  TrendUpIcon,
  ExternalIcon,
  ClockIcon,
  RoadIcon,
  TimelinesIcon,
  ChevronIcon,
} from "@/components/icons";
import { Accordion, AccordionItemDef } from "@/components/accordion";
import { LifeCycleView } from "@/components/life-cycle-view";

type IconCmp = (p: SVGProps<SVGSVGElement> & { size?: number }) => JSX.Element;

const FACTOR_ICON: Record<string, IconCmp> = {
  mortgage: BankIcon,
  rent: BankIcon,
  tax: ScalesIcon,
  insurance: ShieldIcon,
  "renters-insurance": ShieldIcon,
  maintenance: WrenchIcon,
  hoa: BuildingIcon,
  utilities: BoltIcon,
  commute: RoadIcon,
};

interface Props {
  country: Country;
  annualSalary: number;
  annualRatePct: number;
  downPayment: number;
}

export function HouseAnalysisPanel({ country, annualSalary, annualRatePct, downPayment }: Props) {
  const [mode, setMode] = useState<Mode>("buy");
  const [listPrice, setListPrice] = useState(650000);
  const [monthlyRent, setMonthlyRent] = useState(2600);
  const [estValue, setEstValue] = useState(0);
  const [propertyTaxPct, setPropertyTaxPct] = useState(1.0);
  const [monthlyHoa, setMonthlyHoa] = useState(0);
  const [crimeLevel, setCrimeLevel] = useState<CrimeLevel>(1);
  const [climateRiskPct, setClimateRiskPct] = useState(0);
  const [commuteKm, setCommuteKm] = useState(18);
  const [commuteMins, setCommuteMins] = useState(35);
  const [residency, setResidency] = useState<Residency>("citizen");
  const [section, setSection] = useState<string | null>("bank");
  const [open, setOpen] = useState<string | null>(null);
  const [showYears, setShowYears] = useState(false);

  const cur = country.currency;
  const fmt = (n: number) => formatMoney(n, cur);

  const hourlyValue = useMemo(() => Math.max(5, annualSalary / (48 * 40)), [annualSalary]);

  const input: HouseAnalysisInput = useMemo(
    () => ({
      mode,
      listPrice,
      monthlyRent,
      estValue,
      downPayment,
      annualRatePct,
      termYears: 25,
      propertyTaxPct,
      insurancePct: 0.4,
      maintenancePct: 1.0,
      monthlyHoa,
      monthlyUtilities: 150,
      crimeLevel,
      climateRiskPct,
      regionAppreciationPct: 3,
      inflationPct: 3,
      horizonYears: 25,
      annualRentGrowthPct: 3,
      commuteKmOneWay: commuteKm,
      commuteDaysPerWeek: 5,
      commuteCostPerKm: 0.21, // CRA-style per-km, fuel + wear
      commuteMinsOneWay: commuteMins,
      hourlyValue,
      residency,
      countryCode: country.code,
    }),
    [
      mode, listPrice, monthlyRent, estValue, downPayment, annualRatePct, propertyTaxPct,
      monthlyHoa, crimeLevel, climateRiskPct, commuteKm, commuteMins, hourlyValue,
      residency, country.code,
    ]
  );

  const r = useMemo(() => computeHouseAnalysis(input), [input]);

  // The output, as clean accordion sections — one idea open at a time.
  const sections: AccordionItemDef[] = [];

  if (r.bank) {
    sections.push({
      id: "bank",
      icon: BankIcon,
      title: "How the bank makes money on you",
      summary: `${fmt(r.bank.totalInterest)} of interest over ${input.termYears} years`,
      badge: `${r.bank.interestSharePct.toFixed(0)}% interest`,
      children: (
        <div className="space-y-3">
          <p className="text-sm text-paper/75 leading-relaxed">
            You borrow {fmt(r.bank.loan)}. Over {input.termYears} years you hand back{" "}
            {fmt(r.bank.totalPaid)} — and {fmt(r.bank.totalInterest)} of that is pure interest, the
            bank&apos;s profit. Early on, almost every payment is interest; you barely own anything yet.
          </p>
          <div className="grid grid-cols-1 xs:grid-cols-3 gap-2 text-center">
            <Stat label="You repay in total" value={fmt(r.bank.totalPaid)} />
            <Stat label="Goes to the bank" value={fmt(r.bank.totalInterest)} accent />
            <Stat label="Of every payment" value={`${r.bank.interestSharePct.toFixed(0)}%`} />
          </div>
          <AmortBars schedule={r.bank.schedule} fmt={fmt} />
          <p className="text-xs text-paper/60 leading-relaxed">
            Year 1: {fmt(r.bank.firstYearInterest)} interest vs only {fmt(r.bank.firstYearPrincipal)}{" "}
            building your equity. That&apos;s the front-loading.
          </p>
          <button onClick={() => setShowYears((s) => !s)} className="text-xs text-accent hover:underline">
            {showYears ? "Hide" : "Show"} every year
          </button>
          {showYears && (
            <div className="overflow-hidden rounded-lg border border-white/10">
              <div className="grid grid-cols-4 gap-px bg-white/10 text-[11px]">
                {["Year", "Interest (bank)", "Principal (you)", "Owed after"].map((h) => (
                  <div key={h} className="bg-black/40 px-2 py-1.5 font-medium text-paper/70">{h}</div>
                ))}
                {r.bank.schedule.map((y) => (
                  <Row key={y.year} cells={[String(y.year), fmt(y.interest), fmt(y.principal), fmt(y.balance)]} />
                ))}
              </div>
            </div>
          )}
        </div>
      ),
    });
  }

  if (r.rateShock) {
    sections.push({
      id: "rate",
      icon: TrendUpIcon,
      tone: "danger",
      title: "Fixed vs floating rate",
      summary: "What a rising market could do to your payment",
      badge: `up to ${fmt(r.rateShock.worstMonthly)}/mo`,
      children: (
        <div className="space-y-3">
          <p className="text-sm text-paper/75 leading-relaxed">
            On a <span className="text-paper font-medium">fixed</span> rate your payment can&apos;t move.
            On a <span className="text-paper font-medium">floating</span> (variable) rate it climbs with
            the market — and nobody steers the market for you.
          </p>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-paper/70">Now, at {r.rateShock.baseRatePct.toFixed(1)}%</span>
              <span className="font-semibold tabular-nums">{fmt(r.rateShock.baseMonthly)}/mo</span>
            </div>
            {r.rateShock.steps.map((s) => (
              <div key={s.ratePct} className="flex items-center justify-between text-sm">
                <span className="text-paper/70">If it rises to {s.ratePct.toFixed(1)}%</span>
                <span className="font-semibold tabular-nums text-red-300">
                  {fmt(s.monthly)}/mo <span className="text-xs text-paper/50">(+{fmt(s.deltaMonthly)})</span>
                </span>
              </div>
            ))}
          </div>
          <p className="text-sm text-paper/80 leading-relaxed">{r.rateShock.verdict}</p>
          <SourceLink s={SOURCES.variableRateRisk} />
        </div>
      ),
    });
  }

  sections.push({
    id: "life",
    icon: TimelinesIcon,
    tone: "info",
    title: "You vs the house, over a lifetime",
    summary: "Your income rises then stops — the house only gets costlier",
    children: (
      <LifeCycleView
        country={country}
        age={30}
        annualSalary={annualSalary}
        homeValue={mode === "buy" ? listPrice : Math.max(listPrice, monthlyRent * 200)}
        downPayment={downPayment}
        effectiveRatePct={r.residencyEffect?.effectiveRatePct ?? annualRatePct}
        termYears={25}
        propertyTaxPct={propertyTaxPct}
        insurancePct={0.4}
        maintenancePct={1.0}
        appreciationPct={3}
      />
    ),
  });

  if (r.residencyEffect && r.residencyEffect.premiumPerYear > 0.5) {
    sections.push({
      id: "status",
      icon: BuildingIcon,
      tone: "info",
      title: `What your status costs you`,
      summary: `${r.residencyEffect.rule.label} vs a citizen, same loan`,
      badge: `+${fmt(r.residencyEffect.premiumPerYear)}/yr`,
      children: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 text-center">
            <Stat label="A citizen pays" value={`${fmt(r.residencyEffect.citizenMonthly)}/mo`} />
            <Stat label="You pay (same loan)" value={`${fmt(r.residencyEffect.yourMonthly)}/mo`} accent />
          </div>
          <p className="text-sm text-paper/80 leading-relaxed">
            {r.residencyEffect.rule.note}
            {r.residencyEffect.premiumPerYear > 0 && (
              <> That&apos;s about <span className="text-paper font-medium">{fmt(r.residencyEffect.premiumPerYear)}/yr</span> more on the mortgage alone.</>
            )}
            {r.residencyEffect.requiredDownShort > 0 && (
              <> You&apos;d also need <span className="text-paper font-medium">{fmt(r.residencyEffect.requiredDownShort)}</span> more down to clear the {r.residencyEffect.rule.minDownPct}% floor.</>
            )}
            {r.residencyEffect.foreignBuyerTax > 0 && (
              <> Plus a foreign-buyer tax around <span className="text-paper font-medium">{fmt(r.residencyEffect.foreignBuyerTax)}</span> at purchase.</>
            )}
          </p>
          <SourceLink s={residency === "nonResident" ? SOURCES.foreignBuyer : SOURCES.newcomerMortgage} />
        </div>
      ),
    });
  }

  if (r.taxMismatch && r.taxMismatch.youPayForRiskTwice) {
    sections.push({
      id: "tax",
      icon: ScalesIcon,
      tone: "warn",
      title: "Does your risk lower your tax?",
      summary: "It doesn't — but it should. You pay for the danger twice.",
      badge: `should be ${fmt(r.taxMismatch.riskAdjustedTax)}`,
      children: (
        <div className="space-y-3">
          <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 text-center">
            <Stat label="Tax as charged (on value)" value={fmt(r.taxMismatch.valueOnlyTax)} />
            <Stat label="Risk-fair tax (should be)" value={fmt(r.taxMismatch.riskAdjustedTax)} accent />
          </div>
          <p className="text-sm text-paper/80 leading-relaxed">{r.taxMismatch.verdict}</p>
          <div className="flex flex-col gap-1">
            <SourceLink s={SOURCES.propertyTaxAdValorem} />
            <SourceLink s={SOURCES.circuitBreaker} />
          </div>
        </div>
      ),
    });
  }

  sections.push({
    id: "factors",
    icon: WrenchIcon,
    title: "Every cost, line by line",
    summary: `${r.factors.length} things you'll actually pay`,
    badge: `${fmt(r.monthlyAllIn)}/mo`,
    children: (
      <div className="space-y-2">
        {r.factors.map((f) => (
          <FactorCard
            key={f.key}
            f={f}
            fmt={fmt}
            open={open === f.key}
            onToggle={() => setOpen(open === f.key ? null : f.key)}
          />
        ))}
      </div>
    ),
  });

  sections.push({
    id: "time",
    icon: ClockIcon,
    title: "Where it goes over time",
    summary: "Costs climb; a fixed mortgage shrinks in real terms",
    children: (
      <div className="space-y-2">
        <div className="grid grid-cols-1 xs:grid-cols-2 gap-2 text-center">
          <Stat label="Year 1 (all-in)" value={fmt(r.projection[0]?.nominal ?? 0)} />
          <Stat
            label={`Year ${r.projection.length} (today's money)`}
            value={fmt(r.projection[r.projection.length - 1]?.real ?? 0)}
          />
        </div>
        <p className="text-xs text-paper/60 leading-relaxed">
          Tax, insurance and upkeep climb with the home&apos;s value; a fixed mortgage stays flat, so
          inflation quietly shrinks its real weight. The &quot;today&apos;s money&quot; figure strips
          out {input.inflationPct}%/yr inflation.
        </p>
      </div>
    ),
  });

  return (
    <section className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5 sm:p-6">
      <div className="flex flex-col gap-1">
        <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">
          House analysis · drill down one property
        </div>
        <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
          Understand a specific home
        </h2>
        <p className="mt-1 text-sm text-paper/70 leading-relaxed">
          Open a listing on your portal, copy its numbers in here, and see where every dollar
          goes — the bank&apos;s cut, the tax that ignores your risk, the commute your life pays.
        </p>
      </div>

      {/* Rent / Buy toggle */}
      <div className="mt-5 inline-flex rounded-xl border border-white/10 p-1 bg-black/20">
        {(["buy", "rent"] as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => setMode(m)}
            className={`min-w-[88px] rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
              mode === m ? "bg-accent text-black" : "text-paper/70 hover:text-paper"
            }`}
          >
            {m === "buy" ? "Buying" : "Renting"}
          </button>
        ))}
      </div>

      {/* Paste-the-listing inputs — mobile-first 1col → 2col */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
        {mode === "buy" ? (
          <NumField label={`List price (${cur})`} value={listPrice} onChange={setListPrice} />
        ) : (
          <NumField label={`Monthly rent (${cur})`} value={monthlyRent} onChange={setMonthlyRent} />
        )}
        <NumField
          label={`Portal est. value (${cur}) — optional`}
          value={estValue}
          onChange={setEstValue}
          placeholder="defaults to list price"
        />
        {mode === "buy" && (
          <>
            <NumField label="Property tax %/yr" value={propertyTaxPct} onChange={setPropertyTaxPct} step={0.05} />
            <NumField label={`Condo / strata fee (${cur}/mo)`} value={monthlyHoa} onChange={setMonthlyHoa} />
          </>
        )}
        <NumField label="Commute — km each way" value={commuteKm} onChange={setCommuteKm} />
        <NumField label="Commute — minutes each way" value={commuteMins} onChange={setCommuteMins} />
      </div>

      {/* Crime + climate — the risk that drives the mismatch */}
      <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs text-paper/60 mb-1.5">Crime in the area</label>
          <div className="flex flex-wrap gap-1.5">
            {CRIME_LABELS.map((lbl, i) => (
              <button
                key={lbl}
                onClick={() => setCrimeLevel(i as CrimeLevel)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  crimeLevel === i ? "bg-accent text-black" : "bg-white/5 text-paper/70 hover:text-paper"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
        <NumField
          label="Climate / disaster load on insurance (%)"
          value={climateRiskPct}
          onChange={setClimateRiskPct}
        />
      </div>

      {/* Who you are to the lender — changes the loan itself */}
      {mode === "buy" && (
        <div className="mt-4">
          <label className="block text-xs text-paper/60 mb-1.5">Your status (the lender prices this)</label>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["citizen", "Citizen"],
                ["pr", "PR"],
                ["newcomer", "Newcomer"],
                ["workPermit", "Closed work permit"],
                ["nonResident", "Non-resident"],
              ] as [Residency, string][]
            ).map(([val, lbl]) => (
              <button
                key={val}
                onClick={() => setResidency(val)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  residency === val ? "bg-accent text-black" : "bg-white/5 text-paper/70 hover:text-paper"
                }`}
              >
                {lbl}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Headline */}
      <div className="mt-6 rounded-xl border border-accent/30 bg-accent/[0.06] p-4">
        <div className="text-[11px] font-mono uppercase tracking-wider text-accent">All-in, now</div>
        <div className="mt-1 text-3xl font-semibold">{fmt(r.monthlyAllIn)}<span className="text-base text-paper/60">/mo</span></div>
        <p className="mt-1.5 text-sm text-paper/75 leading-relaxed">{r.headline}</p>
      </div>

      {/* Everything below reads one idea at a time — a clean accordion. */}
      <div className="mt-5">
        <div className="mb-2.5 font-mono text-[11px] uppercase tracking-wider text-paper/45">
          Open any part to understand it
        </div>
        <Accordion items={sections} openId={section} onOpen={setSection} />
      </div>

      {/* Verify on your portal — honest link-out */}
      <a
        href="https://housesigma.com/"
        target="_blank"
        rel="noreferrer"
        className="mt-5 inline-flex items-center gap-2 text-sm text-accent hover:underline"
      >
        Verify these numbers on HouseSigma
        <ExternalIcon className="h-3.5 w-3.5" />
      </a>
    </section>
  );
}

function FactorCard({
  f,
  fmt,
  open,
  onToggle,
}: {
  f: Factor;
  fmt: (n: number) => string;
  open: boolean;
  onToggle: () => void;
}) {
  const Icon = FACTOR_ICON[f.key] ?? CrimeIcon;
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full flex items-center gap-3 p-3.5 text-left hover:bg-white/[0.03] transition-colors"
      >
        <Icon className="h-4 w-4 text-accent shrink-0" />
        <span className="flex-1 text-sm font-medium">{f.label}</span>
        <span className="text-sm font-semibold tabular-nums">{fmt(f.annual)}<span className="text-xs text-paper/50">/yr</span></span>
        <ChevronIcon className={`h-3.5 w-3.5 text-paper/40 transition-transform duration-300 ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <div className="px-3.5 pb-3.5 pt-0 space-y-2">
          <p className="text-sm text-paper/75 leading-relaxed">{f.why}</p>
          {f.timeNote && (
            <p className="flex items-start gap-1.5 text-sm text-amber-200/90 leading-relaxed">
              <ClockIcon className="h-4 w-4 mt-0.5 shrink-0" /> {f.timeNote}
            </p>
          )}
          {f.shouldBe && (
            <div className="rounded-lg border border-amber-400/25 bg-amber-400/[0.05] p-2.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-amber-300">
                How it should be
              </div>
              <div className="mt-0.5 text-sm">
                <span className="font-semibold">{fmt(f.shouldBe.annual)}/yr</span>{" "}
                <span className="text-paper/70">— {f.shouldBe.note}</span>
              </div>
            </div>
          )}
          {f.rising && (
            <div className="text-xs text-paper/50">↑ This one structurally climbs over time.</div>
          )}
        </div>
      )}
    </div>
  );
}

function AmortBars({
  schedule,
  fmt,
}: {
  schedule: { year: number; interest: number; principal: number }[];
  fmt: (n: number) => string;
}) {
  // Sample every ~5 years so the bar strip stays readable on a phone.
  const step = Math.max(1, Math.round(schedule.length / 6));
  const pts = schedule.filter((_, i) => i % step === 0 || i === schedule.length - 1);
  const max = Math.max(...pts.map((p) => p.interest + p.principal), 1);
  return (
    <>
      <div className="mt-3 flex items-end gap-1.5" style={{ height: 96 }}>
        {pts.map((p) => {
          const total = p.interest + p.principal;
          const h = Math.max(4, (total / max) * 92); // px height of the whole bar
          const iShare = total > 0 ? (p.interest / total) * 100 : 0;
          return (
            <div
              key={p.year}
              className="flex-1 flex flex-col items-center justify-end h-full"
              title={`Yr ${p.year}: ${fmt(p.interest)} interest, ${fmt(p.principal)} principal`}
            >
              <div
                className="w-full rounded-t bg-paper/15 overflow-hidden flex flex-col justify-start"
                style={{ height: h }}
              >
                <div className="w-full bg-accent/80" style={{ height: `${iShare}%` }} />
              </div>
              <span className="mt-1 text-[9px] text-paper/40">{p.year}</span>
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex items-center gap-3 text-[10px] text-paper/50">
        <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-accent/80" /> interest (the bank)</span>
        <span className="inline-flex items-center gap-1"><span className="inline-block h-2 w-2 rounded-sm bg-paper/15" /> principal (your equity)</span>
      </div>
    </>
  );
}

function Row({ cells }: { cells: string[] }) {
  return (
    <>
      {cells.map((c, i) => (
        <div
          key={i}
          className={`bg-black/20 px-2 py-1.5 tabular-nums ${i === 0 ? "text-paper/60" : i === 1 ? "text-accent" : "text-paper/80"}`}
        >
          {c}
        </div>
      ))}
    </>
  );
}

function SourceLink({ s }: { s: { label: string; url: string } }) {
  return (
    <a
      href={s.url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex items-start gap-1 text-[11px] text-paper/50 hover:text-accent transition-colors"
    >
      <ExternalIcon className="h-3 w-3 mt-0.5 shrink-0" />
      <span className="underline underline-offset-2">Source: {s.label}</span>
    </a>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="min-w-0 rounded-lg bg-white/[0.03] p-2.5">
      <div className="text-[10px] uppercase tracking-wider text-paper/50 leading-tight">{label}</div>
      <div className={`mt-0.5 text-sm sm:text-base font-semibold tabular-nums break-words ${accent ? "text-accent" : ""}`}>{value}</div>
    </div>
  );
}

function NumField({
  label,
  value,
  onChange,
  step = 1,
  placeholder,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  step?: number;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="block text-xs text-paper/60 mb-1.5">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        value={value || ""}
        placeholder={placeholder}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="w-full rounded-lg border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-paper focus:border-accent focus:outline-none"
      />
    </label>
  );
}
