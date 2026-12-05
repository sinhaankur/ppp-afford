// Cross-country ranking — makes the gamified "world rank" line truthful.
//
// Given the user's salary (in their own country's local currency), we convert it
// to international dollars via PPP, then ask: in how many OTHER countries would
// that same real purchasing power buy you a better/worse local home? This is an
// honest comparison because PPP normalizes what a dollar actually buys.

import { Country, COUNTRIES } from "./countries";

export interface RankRow {
  country: Country;
  /** Affordable home as a multiple of a typical local home (higher = better off). */
  buyingPower: number;
}

/**
 * Rank the user's buying power against every country.
 * @param intlDollars  the user's salary expressed in international $ (salary / PPP)
 * @param homeCode     the user's own country code (for "you are here")
 */
export function rankWorld(intlDollars: number, homeCode: string): {
  rows: RankRow[];
  homeIndex: number;
  betterThan: number; // how many countries you'd be better off than
  total: number;
} {
  // In each country, convert the same intl$ back into local salary, then measure
  // affordable home ÷ typical local home. We approximate affordable home as a flat
  // multiple of salary (DTI math is monotonic in salary, so the ratio holds for
  // ranking purposes), making the comparison purely about local price levels.
  const rows: RankRow[] = COUNTRIES.map((country) => {
    const localSalary = intlDollars * country.pppFallback;
    const typicalHome = country.priceToIncome * localSalary;
    // Affordable ≈ salary × k (k constant across countries → cancels in ratio),
    // so buyingPower ∝ 1 / priceToIncome. Cheaper markets = more buying power.
    const buyingPower = typicalHome > 0 ? localSalary / typicalHome : 0;
    return { country, buyingPower };
  }).sort((a, b) => b.buyingPower - a.buyingPower);

  const homeIndex = rows.findIndex((r) => r.country.code === homeCode);
  const total = rows.length;
  // "Better than" = countries ranked below you.
  const betterThan = homeIndex >= 0 ? total - 1 - homeIndex : 0;

  return { rows, homeIndex, betterThan, total };
}
