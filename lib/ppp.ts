// Live PPP conversion factors from the World Bank — free, keyless.
//
// Indicator PA.NUS.PPP = "PPP conversion factor, GDP (LCU per international $)".
// We fetch the most recent non-null value per country. If the live call fails
// (offline, rate-limited, null value), we fall back to the bundled figure in
// lib/countries.ts and flag the result as `live: false` so the UI can say so.
//
// Docs: https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
// Data: https://data.worldbank.org/indicator/PA.NUS.PPP

import { findCountry } from "./countries";

export interface PppResult {
  code: string;
  factor: number; // LCU per international $
  year: number | null;
  live: boolean; // true = from World Bank, false = bundled fallback
}

interface WbEntry {
  countryiso3code: string;
  country: { id: string; value: string };
  date: string;
  value: number | null;
}

// World Bank returns a 2-element array: [metadata, data[]].
type WbResponse = [unknown, WbEntry[] | null];

/**
 * Fetch the latest PPP conversion factor for one country (ISO-2 code).
 * Looks back over the last ~6 years and takes the newest non-null value.
 */
export async function fetchPpp(code: string): Promise<PppResult> {
  const fallback = findCountry(code);
  const fallbackResult: PppResult = {
    code,
    factor: fallback?.pppFallback ?? 1,
    year: null,
    live: false,
  };

  try {
    const url =
      `https://api.worldbank.org/v2/country/${code}` +
      `/indicator/PA.NUS.PPP?format=json&per_page=8&date=2019:2024`;

    const res = await fetch(url, {
      // Revalidate daily — PPP barely moves, and this keeps us polite.
      next: { revalidate: 60 * 60 * 24 },
    });
    if (!res.ok) return fallbackResult;

    const json = (await res.json()) as WbResponse;
    const rows = json[1];
    if (!Array.isArray(rows)) return fallbackResult;

    // Newest first; take the first row with a real value.
    const hit = rows
      .filter((r) => typeof r.value === "number" && r.value > 0)
      .sort((a, b) => Number(b.date) - Number(a.date))[0];

    if (!hit || hit.value == null) return fallbackResult;

    return { code, factor: hit.value, year: Number(hit.date), live: true };
  } catch {
    return fallbackResult;
  }
}

/**
 * Convert a salary from one country's currency to another's while holding REAL
 * purchasing power constant — the heart of the relocation comparison.
 *
 * A PPP factor is "local currency units per international $". So:
 *   intl$  = homeLocal / homeFactor      (home money → a common yardstick)
 *   dest   = intl$ × destFactor          (yardstick → destination money)
 *
 * The result answers: "to live the SAME life you live now, what would you need
 * to earn in the destination?" It is NOT a market exchange rate — it's what the
 * same basket of goods costs in each place.
 */
export function convertByPpp(
  homeLocalAmount: number,
  homeFactor: number,
  destFactor: number
): number {
  if (homeFactor <= 0) return homeLocalAmount;
  const intlDollars = homeLocalAmount / homeFactor;
  return intlDollars * destFactor;
}
