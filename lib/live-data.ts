// Live country data — every feed free + keyless, each with a graceful fallback.
//
// Same honest contract as lib/ppp.ts: fetch the real number; if the call fails
// (offline, rate-limited, null), fall back to a bundled figure and flag live:false
// so the UI can say "estimate" instead of pretending it's live.
//
// Sources (all keyless):
//   • World Bank Indicators API — CPI inflation, population growth, net migration,
//     unemployment. https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
//   • Bank of Canada Valet API — the policy (overnight target) rate, for Canada.
//     https://www.bankofcanada.ca/valet/docs
//
// No home-price index is cleanly keyless worldwide, so appreciation stays a bundled,
// editable assumption (clearly labelled) rather than a fake "live" number.

import { findCountry } from "./countries";

export interface LiveMetric {
  value: number | null;
  year: number | null;
  live: boolean; // true = fetched, false = bundled fallback / unavailable
  unit: string; // "%", "people", etc. — for display
}

export interface LiveData {
  code: string;
  policyRate: LiveMetric; // central-bank policy rate (%)
  mortgageRate: LiveMetric; // typical 5-year conventional mortgage (%) — CA: BoC Valet
  inflation: LiveMetric; // CPI inflation (%)
  populationGrowth: LiveMetric; // annual %
  netMigration: LiveMetric; // people/year
  unemployment: LiveMetric; // %
}

const WB = (code: string, indicator: string) =>
  `https://api.worldbank.org/v2/country/${code}/indicator/${indicator}?format=json&per_page=8&date=2018:2025`;

/** Fetch the newest non-null World Bank value for one indicator. */
async function wbLatest(code: string, indicator: string): Promise<{ value: number; year: number } | null> {
  try {
    const res = await fetch(WB(code, indicator), { next: { revalidate: 60 * 60 * 24 } });
    if (!res.ok) return null;
    const json = (await res.json()) as [unknown, Array<{ date: string; value: number | null }> | null];
    const rows = json[1];
    if (!Array.isArray(rows)) return null;
    const hit = rows
      .filter((r) => typeof r.value === "number")
      .sort((a, b) => Number(b.date) - Number(a.date))[0];
    return hit && hit.value != null ? { value: hit.value, year: Number(hit.date) } : null;
  } catch {
    return null;
  }
}

/** Bank of Canada Valet — most recent observation for any series ID (keyless).
 *  V39079 = overnight target rate; V80691335 = 5-year conventional mortgage. */
async function bocSeries(series: string): Promise<{ value: number; year: number } | null> {
  try {
    const res = await fetch(
      `https://www.bankofcanada.ca/valet/observations/${series}/json?recent=1`,
      { next: { revalidate: 60 * 60 * 12 } }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { observations: Array<Record<string, { v: string } | string>> };
    const obs = json.observations?.[json.observations.length - 1];
    if (!obs) return null;
    const raw = (obs[series] as { v: string })?.v;
    const date = obs["d"] as string;
    const value = raw != null ? Number(raw) : NaN;
    return isFinite(value) ? { value, year: Number((date || "").slice(0, 4)) } : null;
  } catch {
    return null;
  }
}

export async function fetchLiveData(code: string): Promise<LiveData> {
  const c = findCountry(code);
  const na = (unit: string, fallback: number | null = null): LiveMetric => ({
    value: fallback,
    year: null,
    live: false,
    unit,
  });

  const [cpi, popG, netM, unemp, boc, bocMtg] = await Promise.all([
    wbLatest(code, "FP.CPI.TOTL.ZG"),
    wbLatest(code, "SP.POP.GROW"),
    wbLatest(code, "SM.POP.NETM"),
    wbLatest(code, "SL.UEM.TOTL.ZS"),
    code === "CA" ? bocSeries("V39079") : Promise.resolve(null),
    code === "CA" ? bocSeries("V80691335") : Promise.resolve(null), // 5yr conventional mortgage
  ]);

  const policyRate: LiveMetric = boc
    ? { value: boc.value, year: boc.year, live: true, unit: "%" }
    : // elsewhere: use the bundled central-bank policy rate if we have one.
      c?.policyRate != null
      ? { value: c.policyRate, year: null, live: false, unit: "%" }
      : na("%", c?.avgMortgageRate ?? null);

  const mortgageRate: LiveMetric = bocMtg
    ? { value: bocMtg.value, year: bocMtg.year, live: true, unit: "%" }
    : // elsewhere: the bundled typical mortgage rate (not live, but honest).
      na("%", c?.avgMortgageRate ?? null);

  return {
    code,
    policyRate,
    mortgageRate,
    inflation: cpi
      ? { value: cpi.value, year: cpi.year, live: true, unit: "%" }
      : na("%", 3),
    populationGrowth: popG
      ? { value: popG.value, year: popG.year, live: true, unit: "%" }
      : na("%"),
    netMigration: netM
      ? { value: netM.value, year: netM.year, live: true, unit: "people/yr" }
      : na("people/yr"),
    unemployment: unemp
      ? { value: unemp.value, year: unemp.year, live: true, unit: "%" }
      : na("%"),
  };
}
