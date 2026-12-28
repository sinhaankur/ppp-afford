"use client";

// The markets panel — the country you're leaving, the country you're going to,
// on the same open indicators. Three tabs, every number linked back to the
// World Bank endpoint it came from, so nothing here has to be taken on trust.

import { useEffect, useMemo, useState } from "react";
import { Country } from "@/lib/countries";
import {
  MARKET_GROUPS,
  MARKET_INDICATORS,
  MarketsResult,
  MarketGroupId,
  MarketValue,
  WB_INDICATOR_PAGE,
} from "@/lib/markets";
import { formatIntlDollars } from "@/lib/format";
import { cn } from "@/lib/utils";

function fmt(v: number, unit: "pct" | "intl$"): string {
  if (unit === "intl$") return formatIntlDollars(v);
  return `${v.toFixed(1)}%`;
}

export function MarketsPanel({ home, dest }: { home: Country; dest: Country }) {
  const [tab, setTab] = useState<MarketGroupId>("jobs");
  const [data, setData] = useState<MarketsResult | null>(null);
  const [failed, setFailed] = useState(false);

  const samePlace = home.code === dest.code;

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setFailed(false);
    fetch(`/api/markets?home=${home.code}&dest=${dest.code}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad response"))))
      .then((json: MarketsResult) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [home.code, dest.code]);

  const indicators = useMemo(
    () => MARKET_INDICATORS.filter((i) => i.group === tab),
    [tab]
  );

  const valueOf = (code: string, side: "home" | "dest"): MarketValue => {
    const row = data?.rows.find((r) => r.code === code);
    return row ? row[side] : { value: null, year: null };
  };

  function onTabKey(e: React.KeyboardEvent<HTMLDivElement>) {
    const i = MARKET_GROUPS.findIndex((g) => g.id === tab);
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const next =
        e.key === "ArrowRight"
          ? MARKET_GROUPS[(i + 1) % MARKET_GROUPS.length]
          : MARKET_GROUPS[(i - 1 + MARKET_GROUPS.length) % MARKET_GROUPS.length];
      setTab(next.id);
    }
  }

  return (
    <section aria-labelledby="markets-title">
      <header className="border-b border-ink/10 pb-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent">
          The market
        </div>
        <h2
          id="markets-title"
          className="mt-1.5 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] text-ink"
        >
          {samePlace ? `How ${home.name} works` : `${home.name} vs ${dest.name}`}
        </h2>
        <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-ink/70">
          Your salary decides what you can borrow. These decide what the country around it is
          doing — whether there&apos;s work, whether pay is rising, and what inflation does to your
          rent. {samePlace ? "One column, because you're staying put." : "Three tabs, same open indicators on both sides."}
        </p>
      </header>

      <div
        role="tablist"
        aria-label="Market indicators"
        onKeyDown={onTabKey}
        className="mt-5 inline-flex flex-wrap gap-1 rounded-full border border-ink/10 bg-sheet/80 p-1"
      >
        {MARKET_GROUPS.map((g) => {
          const on = g.id === tab;
          return (
            <button
              key={g.id}
              type="button"
              role="tab"
              id={`markets-tab-${g.id}`}
              aria-selected={on}
              aria-controls={`markets-panel-${g.id}`}
              onClick={() => setTab(g.id)}
              className={cn(
                "rounded-full px-4 py-2 text-[12.5px] font-medium transition-colors duration-150",
                on ? "bg-felt text-paper" : "text-ink/70 hover:bg-ink/[0.06] hover:text-ink"
              )}
            >
              {g.label}
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-[12px] leading-relaxed text-ink/60">
        {MARKET_GROUPS.find((g) => g.id === tab)!.blurb}
      </p>

      <div
        role="tabpanel"
        id={`markets-panel-${tab}`}
        aria-labelledby={`markets-tab-${tab}`}
        className="mt-5 space-y-4"
      >
        {failed && (
          <p className="rounded-2xl border border-ink/10 bg-sheet/70 p-4 text-[13px] text-ink/70">
            The open data feed didn&apos;t answer. Nothing here is guessed — try again in a moment.
          </p>
        )}

        {!failed &&
          indicators.map((ind) => (
            <MarketRow
              key={ind.code}
              label={ind.label}
              note={ind.note}
              unit={ind.unit}
              good={ind.good}
              code={ind.code}
              skew={ind.skew}
              homeLabel={home.code}
              destLabel={dest.code}
              home={valueOf(ind.code, "home")}
              dest={valueOf(ind.code, "dest")}
              single={samePlace}
              loading={!data}
            />
          ))}
      </div>

      <footer className="mt-6 rounded-2xl border border-ink/10 bg-sheet/70 p-4 text-[11px] leading-relaxed text-ink/65">
        <p>
          Every figure above is a raw World Bank indicator, fetched server-side and cached for a
          day. If a country hasn&apos;t reported a value, the row says so instead of filling the
          gap.
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
          <a
            href="https://datahelpdesk.worldbank.org/knowledgebase/articles/889392"
            target="_blank"
            rel="noreferrer"
            className="font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
          >
            Indicators API docs ↗
          </a>
          <a
            href={
              samePlace
                ? `https://api.worldbank.org/v2/country/${home.code}/indicator/SL.UEM.TOTL.ZS?format=json`
                : `https://api.worldbank.org/v2/country/${home.code};${dest.code}/indicator/SL.UEM.TOTL.ZS?format=json`
            }
            target="_blank"
            rel="noreferrer"
            className="font-medium text-accent underline decoration-accent/30 underline-offset-2 transition-colors hover:decoration-accent"
          >
            Raw JSON for this pair ↗
          </a>
          <span className="text-ink/55">World Bank Open Data · CC BY 4.0</span>
        </p>
      </footer>
    </section>
  );
}

function MarketRow({
  label,
  note,
  unit,
  good,
  code,
  skew,
  homeLabel,
  destLabel,
  home,
  dest,
  single,
  loading,
}: {
  label: string;
  note: string;
  unit: "pct" | "intl$";
  good: "lower" | "higher" | "none";
  code: string;
  skew?: boolean;
  homeLabel: string;
  destLabel: string;
  home: MarketValue;
  dest: MarketValue;
  single: boolean;
  loading: boolean;
}) {
  const hv = home.value;
  const dv = dest.value;
  const scale = Math.max(hv ?? 0, dv ?? 0, unit === "intl$" ? 1 : 1);

  // The comparison is only meaningful when both sides reported the same year-ish
  // figure and the two places are actually different.
  const comparable = !single && hv != null && dv != null;
  const delta = comparable ? (dv as number) - (hv as number) : null;
  const deltaGood =
    delta == null || good === "none" || delta === 0
      ? null
      : (good === "lower" && delta < 0) || (good === "higher" && delta > 0);

  return (
    <article className="rounded-2xl border border-ink/10 bg-sheet/85 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          {label}
          {skew && (
            <span
              title="ILO-modelled estimate — the source advises against ranking countries on it. Read it as a rough shape, not a precise figure."
              className="cursor-help rounded-full border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase tracking-wide text-amber-700"
            >
              ≈ modelled
            </span>
          )}
        </h3>
        <a
          href={WB_INDICATOR_PAGE(code)}
          target="_blank"
          rel="noreferrer"
          className="font-mono text-[10px] uppercase tracking-[0.14em] text-ink/55 underline decoration-ink/20 underline-offset-2 transition-colors hover:text-accent hover:decoration-accent/40"
        >
          {code} ↗
        </a>
      </div>
      <p className="mt-1 text-[11.5px] leading-relaxed text-ink/60">{note}</p>

      <div className="mt-3.5 space-y-2">
        <Bar
          label={homeLabel}
          value={hv}
          year={home.year}
          unit={unit}
          scale={scale}
          tone="home"
          loading={loading}
        />
        {!single && (
          <Bar
            label={destLabel}
            value={dv}
            year={dest.year}
            unit={unit}
            scale={scale}
            tone="dest"
            loading={loading}
          />
        )}
      </div>

      {delta != null && (
        <p className="mt-3 flex items-center gap-2 text-[11.5px] text-ink/65">
          <span
            className={cn(
              "rounded-full px-2 py-0.5 font-mono text-[10px] font-medium tabular-nums",
              deltaGood === true
                ? "bg-felt/10 text-felt"
                : deltaGood === false
                  ? "bg-accent/10 text-accent"
                  : "bg-ink/10 text-ink/70"
            )}
          >
            {delta > 0 ? "+" : delta < 0 ? "−" : ""}
            {unit === "intl$"
              ? formatIntlDollars(Math.abs(delta))
              : `${Math.abs(delta).toFixed(1)} pts`}
          </span>
          <span>
            {destLabel} vs {homeLabel}
            {deltaGood == null ? "" : deltaGood ? " — the friendlier number" : " — the harder number"}
          </span>
        </p>
      )}
    </article>
  );
}

function Bar({
  label,
  value,
  year,
  unit,
  scale,
  tone,
  loading,
}: {
  label: string;
  value: number | null;
  year: number | null;
  unit: "pct" | "intl$";
  scale: number;
  tone: "home" | "dest";
  loading: boolean;
}) {
  const pct = value != null && scale > 0 ? Math.max(1.5, Math.min(100, (value / scale) * 100)) : 0;

  return (
    <div className="flex items-center gap-3">
      <span className="w-8 shrink-0 font-mono text-[10px] uppercase tracking-[0.12em] text-ink/55">
        {label}
      </span>
      <div className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
        {!loading && value != null && (
          <div
            className={cn(
              "h-full rounded-full transition-[width] duration-500 ease-house",
              tone === "dest" ? "bg-accent" : "bg-ink/35"
            )}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
      <span className="w-[6.5rem] shrink-0 text-right font-mono text-[11.5px] font-medium tabular-nums text-ink">
        {loading ? "…" : value != null ? fmt(value, unit) : "no data"}
        {!loading && value != null && year != null && (
          <span className="ml-1 font-normal text-ink/45">{year}</span>
        )}
      </span>
    </div>
  );
}
