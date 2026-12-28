"use client";

// "Country, live" — a small dashboard of real, keyless feeds for the chosen country,
// each with its freshness and source, degrading silently to a bundled estimate when a
// feed is down. It also tells the land story: the ground is finite, demand (people +
// migration) only grows against it, so the price climbs even though the land itself
// never wears out or runs out of use.

import { useEffect, useState } from "react";
import { Country } from "@/lib/countries";
import { LiveData, LiveMetric } from "@/lib/live-data";
import { BankIcon, TrendUpIcon, HouseholdIcon, ScalesIcon, BoltIcon, ExternalIcon } from "@/components/icons";

function fmtMetric(m: LiveMetric): string {
  if (m.value == null) return "—";
  if (m.unit === "people/yr") return Math.round(m.value).toLocaleString() + "/yr";
  return `${m.value.toFixed(m.unit === "%" ? 1 : 0)}${m.unit === "%" ? "%" : ""}`;
}

export function LiveDataPanel({ country }: { country: Country }) {
  const [data, setData] = useState<LiveData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setData(null);
    fetch(`/api/live?code=${country.code}`)
      .then((r) => r.json())
      .then((d: LiveData) => {
        if (!cancelled) {
          setData(d);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [country.code]);

  const rows: { icon: (p: { className?: string }) => JSX.Element; label: string; metric?: LiveMetric; src: { label: string; url: string } }[] = data
    ? [
        { icon: BankIcon, label: "Central-bank policy rate", metric: data.policyRate, src: { label: "Bank of Canada / World Bank", url: "https://www.bankofcanada.ca/rates/" } },
        { icon: BankIcon, label: "5-year mortgage rate", metric: data.mortgageRate, src: { label: "Bank of Canada Valet V80691335", url: "https://www.bankofcanada.ca/rates/interest-rates/" } },
        { icon: TrendUpIcon, label: "Inflation (CPI)", metric: data.inflation, src: { label: "World Bank FP.CPI.TOTL.ZG", url: "https://data.worldbank.org/indicator/FP.CPI.TOTL.ZG" } },
        { icon: HouseholdIcon, label: "Population growth", metric: data.populationGrowth, src: { label: "World Bank SP.POP.GROW", url: "https://data.worldbank.org/indicator/SP.POP.GROW" } },
        { icon: HouseholdIcon, label: "Net migration", metric: data.netMigration, src: { label: "World Bank SM.POP.NETM", url: "https://data.worldbank.org/indicator/SM.POP.NETM" } },
        { icon: BoltIcon, label: "Unemployment", metric: data.unemployment, src: { label: "World Bank SL.UEM.TOTL.ZS", url: "https://data.worldbank.org/indicator/SL.UEM.TOTL.ZS" } },
      ]
    : [];

  return (
    <section className="mt-8 rounded-2xl border border-black/10 bg-white/70 p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <ScalesIcon className="h-5 w-5 text-accent" />
        <h2 className="font-display text-[1.75rem] font-semibold leading-[1.05] tracking-[-0.02em] sm:text-[2rem]">{country.name}, live</h2>
      </div>
      <p className="mt-1 text-sm text-ink/70 leading-relaxed">
        The real forces behind your rate, your costs and the price of the home — pulled live, free
        and keyless, with the source on each. If a feed is down it falls back to an estimate and
        says so.
      </p>

      <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {loading &&
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-[72px] animate-pulse rounded-xl border border-black/10 bg-white/70" />
          ))}
        {!loading &&
          rows.map((row) => (
            <div key={row.label} className="rounded-xl border border-black/10 bg-[#fbf8f2] p-3.5">
              <div className="flex items-center gap-2">
                <row.icon className="h-4 w-4 text-accent shrink-0" />
                <span className="flex-1 text-xs text-ink/60">{row.label}</span>
                <Badge metric={row.metric} />
              </div>
              <div className="mt-1 text-xl font-semibold tabular-nums">{row.metric ? fmtMetric(row.metric) : "—"}</div>
              <a
                href={row.src.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1 text-[10px] text-ink/45 hover:text-accent transition-colors"
              >
                <ExternalIcon className="h-2.5 w-2.5" />
                {row.src.label}
              </a>
            </div>
          ))}
      </div>

      {/* The land story — ties the live demand data to why price climbs. */}
      <div className="mt-4 rounded-xl border border-amber-400/25 bg-amber-400/[0.05] p-3.5">
        <p className="text-sm text-ink/85 leading-relaxed">
          <span className="font-semibold text-amber-700">The land doesn&apos;t run out — the price still climbs.</span>{" "}
          Land is finite and it never wears out, but the demand on it only grows: look at the
          population and net-migration numbers above. More people, the same ground, plus zoning
          limits and speculation — so the price rises even though nothing was consumed. You&apos;re
          paying for scarcity that policy creates, not for a thing that got used up.
        </p>
      </div>
    </section>
  );
}

function Badge({ metric }: { metric?: LiveMetric }) {
  if (!metric) return null;
  if (metric.live) {
    return (
      <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10px] font-medium text-accent">
        live{metric.year ? ` ${metric.year}` : ""}
      </span>
    );
  }
  return (
    <span className="rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-medium text-ink/50">estimate</span>
  );
}
