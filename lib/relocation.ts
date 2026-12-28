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
import { AffordResult, computeAffordability } from "./affordability";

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

// ---- Stay vs. Move -------------------------------------------------------
//
// The question behind the whole tool: is the goal *buying a house where I am*, or
// *moving somewhere and then buying*? This puts both outcomes side by side, each
// run in its own country's currency with its own lender terms — so you can see
// what relocating actually does to getting onto the housing ladder.
//
// We assume you keep saving the same share of income (SAVE_RATE of gross) toward a
// 20% deposit. That's an explicit, statable assumption, not a hidden one.

const SAVE_RATE = 0.1; // 10% of gross income saved toward the deposit, per year
const TARGET_DOWN_PCT = 0.2; // the 20% deposit that avoids mortgage insurance

export interface SideResult {
  country: Country;
  salary: number; // gross annual, in THIS country's currency
  result: AffordResult; // the full affordability result, priced here
  lifetimeInterest: number; // total interest over the loan, priced here
  yearsToDeposit: number; // years to reach a 20% deposit on the affordable home
}

export interface StayVsMove {
  stay: SideResult; // buy where you live now
  move: SideResult; // buy after relocating
  // Signed deltas (move − stay), for the plain verdict. Negative years = sooner.
  yearsToDepositDelta: number;
  // A single human verdict line.
  headline: string;
}

/** Interest paid over the life of a level-payment loan, in the loan's currency. */
function lifetimeInterestFor(loan: number, annualRatePct: number, years: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (loan <= 0 || n <= 0) return 0;
  const monthly = r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));
  return Math.max(0, monthly * n - loan);
}

/** Years to save a 20% deposit on the affordable home, given current savings. */
function yearsToDepositFor(maxHomePrice: number, currentSavings: number, salary: number): number {
  const target = maxHomePrice * TARGET_DOWN_PCT;
  const gap = target - Math.max(0, currentSavings);
  if (gap <= 0) return 0; // already there
  const perYear = salary * SAVE_RATE;
  if (perYear <= 0) return Infinity;
  return gap / perYear;
}

/** Compute one side (stay OR move) from a salary + inputs already in its currency. */
function sideFor(
  country: Country,
  salary: number,
  savings: number,
  input: { age: number; monthlyDebts: number; termOverrideYears?: number }
): SideResult {
  const result = computeAffordability({
    annualSalary: salary,
    age: input.age,
    downPayment: savings,
    annualRatePct: country.avgMortgageRate,
    monthlyDebts: input.monthlyDebts,
    termOverrideYears: input.termOverrideYears,
  });
  return {
    country,
    salary,
    result,
    lifetimeInterest: lifetimeInterestFor(result.maxLoan, country.avgMortgageRate, result.mortgageTermYears),
    yearsToDeposit: yearsToDepositFor(result.maxHomePrice, savings, salary),
  };
}

/**
 * Stay-and-buy vs. move-and-buy, from one home salary.
 *
 * STAY runs in the home currency at home's typical rate. MOVE converts salary,
 * savings and debts to the destination at PPP and runs at the destination's rate.
 */
export function compareStayVsMove(
  homeSalary: number,
  homeSavings: number,
  homeMonthlyDebts: number,
  age: number,
  home: Country,
  dest: Country,
  homeFactor: number,
  destFactor: number,
  termOverrideYears?: number
): StayVsMove {
  const stay = sideFor(home, homeSalary, homeSavings, { age, monthlyDebts: homeMonthlyDebts, termOverrideYears });

  const move = sideFor(
    dest,
    convertByPpp(homeSalary, homeFactor, destFactor),
    convertByPpp(homeSavings, homeFactor, destFactor),
    { age, monthlyDebts: convertByPpp(homeMonthlyDebts, homeFactor, destFactor), termOverrideYears }
  );

  const yearsToDepositDelta = move.yearsToDeposit - stay.yearsToDeposit;

  let headline: string;
  if (!isFinite(stay.yearsToDeposit) || !isFinite(move.yearsToDeposit)) {
    headline = `Compare the two columns — what a home costs a local life differs sharply between ${home.name} and ${dest.name}.`;
  } else if (Math.abs(yearsToDepositDelta) < 0.5) {
    headline = `Getting onto the ladder takes about the same time in ${home.name} and ${dest.name}.`;
  } else if (yearsToDepositDelta < 0) {
    headline = `Moving to ${dest.name} gets you onto the housing ladder about ${Math.abs(
      Math.round(yearsToDepositDelta)
    )} ${Math.abs(Math.round(yearsToDepositDelta)) === 1 ? "year" : "years"} sooner.`;
  } else {
    headline = `Staying in ${home.name} gets you onto the ladder about ${Math.round(
      yearsToDepositDelta
    )} ${Math.round(yearsToDepositDelta) === 1 ? "year" : "years"} sooner than moving to ${dest.name}.`;
  }

  return { stay, move, yearsToDepositDelta, headline };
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
