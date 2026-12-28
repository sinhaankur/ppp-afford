// The relocation comparison — pure functions, no React, no I/O.
//
// This is the "I'm moving from A to B" brain. Given what you earn at home and the
// live PPP factors for both countries, it answers three honest questions:
//
//   1. PPP      — what does your current salary FEEL like once you arrive? We hold
//                 real purchasing power constant, not the market exchange rate.
//   2. SETTLING — is buying a home there tighter or easier than at home? We compare
//                 the local price-to-income ratios (how many years of local salary a
//                 typical home costs), which is the real squeeze a resident feels.
//   3. INVESTMENT — once you clear the loan, how much of your life goes to the bank
//                 as interest vs. equity? (Surfaced in the existing panels; this file
//                 hands back the raw price-to-income numbers they build on.)
//
// Everything here is indicative and educational — see the sources in countries.ts.

import { Country } from "./countries";
import { convertByPpp } from "./ppp";

export type Verdict = "easier" | "similar" | "tighter";

export interface RelocationResult {
  // The equivalent salary: what you'd need to earn in the destination to keep the
  // same real buying power you have at home, in the DESTINATION's currency.
  equivalentDestSalary: number;
  // Your real buying power expressed in international dollars (the common yardstick).
  intlDollars: number;
  // Home vs destination price-to-income (years of local salary per typical home).
  homePriceToIncome: number;
  destPriceToIncome: number;
  // The settling verdict and a plain-language headline for it.
  verdict: Verdict;
  // How much tighter/easier, as a signed % change in the price-to-income squeeze.
  // Positive = homes eat MORE years of salary there (tighter). Negative = easier.
  squeezeDeltaPct: number;
  // True when home and destination are the same place (nothing to compare).
  sameCountry: boolean;
}

/**
 * Compare relocating from `home` to `dest`.
 *
 * @param homeSalary  gross annual salary in the HOME currency
 * @param home        home country reference data
 * @param dest        destination country reference data
 * @param homeFactor  PPP factor for home (LCU per intl $) — live or fallback
 * @param destFactor  PPP factor for destination (LCU per intl $) — live or fallback
 */
export function compareRelocation(
  homeSalary: number,
  home: Country,
  dest: Country,
  homeFactor: number,
  destFactor: number
): RelocationResult {
  const sameCountry = home.code === dest.code;

  const intlDollars = homeFactor > 0 ? homeSalary / homeFactor : homeSalary;
  const equivalentDestSalary = convertByPpp(homeSalary, homeFactor, destFactor);

  const homePriceToIncome = home.priceToIncome;
  const destPriceToIncome = dest.priceToIncome;

  // The squeeze is "years of local salary per typical home". More years = tighter.
  // We compare the destination's squeeze to home's, as a signed percentage.
  const squeezeDeltaPct =
    homePriceToIncome > 0
      ? ((destPriceToIncome - homePriceToIncome) / homePriceToIncome) * 100
      : 0;

  // A ±8% band counts as "about the same" — avoids false precision on indicative data.
  let verdict: Verdict;
  if (sameCountry || Math.abs(squeezeDeltaPct) < 8) verdict = "similar";
  else if (squeezeDeltaPct > 0) verdict = "tighter";
  else verdict = "easier";

  return {
    equivalentDestSalary,
    intlDollars,
    homePriceToIncome,
    destPriceToIncome,
    verdict,
    squeezeDeltaPct,
    sameCountry,
  };
}

/** A short, human headline for a verdict — never a raw code. */
export function verdictHeadline(v: Verdict, destName: string): string {
  switch (v) {
    case "easier":
      return `Owning a home in ${destName} is within easier reach than at home.`;
    case "tighter":
      return `Owning a home in ${destName} is a tighter squeeze than at home.`;
    case "similar":
      return `Owning a home in ${destName} is about as hard as it is at home.`;
  }
}
