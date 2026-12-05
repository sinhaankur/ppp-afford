// The affordability engine — pure functions, no React, no I/O.
//
// Grounded in the standard lender methodology (Fannie Mae / CFPB 28/36 DTI rule):
//   • Front-end DTI: housing payment ≤ 28% of gross monthly income.
//   • Back-end DTI: housing + all other debts ≤ 36% of gross monthly income.
//   • Max monthly P&I = min(front-end, back-end) minus taxes/insurance overhead.
//   • Max loan = present value of that payment (inverted amortization formula).
//   • Max home price = max loan + down payment.
// Age sets the mortgage term honestly: a lender won't run a loan far past the
// usual retirement age, so older borrowers get a shorter term → smaller loan.
//
// Refs:
//   https://www.consumerfinance.gov/ (28/36 rule, DTI)
//   https://www.digitalcalculator.info/mortgage-affordability-calculator/methodology/

import { Country } from "./countries";

export interface AffordInput {
  annualSalary: number; // gross, in LOCAL currency
  age: number;
  downPayment: number; // cash, in LOCAL currency
  annualRatePct: number; // mortgage interest rate, %
  monthlyDebts: number; // existing recurring debts, LOCAL currency
  // Optional: override the age-derived mortgage term. When set, the loan uses this
  // term instead of mortgageTermFromAge(age). Still clamped to a sane 5–30yr range.
  termOverrideYears?: number;
}

export interface AffordResult {
  // Rent
  comfortableMonthlyRent: number; // 30% of gross monthly income
  stretchMonthlyRent: number; // 40% — "possible but tight"
  // Buy
  maxMonthlyHousingPayment: number; // the binding DTI ceiling
  maxLoan: number;
  maxHomePrice: number;
  mortgageTermYears: number;
  bindingRatio: "front" | "back";
  // Transparency
  grossMonthlyIncome: number;
}

const FRONT_END = 0.28;
const BACK_END = 0.36;
const RENT_COMFORT = 0.3;
const RENT_STRETCH = 0.4;
// Property tax + insurance as a share of the monthly housing budget that is NOT
// principal & interest. Indicative blended overhead so P&I isn't overstated.
const NON_PI_OVERHEAD = 0.15;
const RETIREMENT_AGE = 70; // loans generally must be repaid by here

/** Mortgage term from age: capped at 30 years, must finish by retirement age. */
export function mortgageTermFromAge(age: number): number {
  const yearsToRetirement = Math.max(5, RETIREMENT_AGE - age);
  return Math.min(30, yearsToRetirement);
}

/** Present value of a level monthly payment — the inverted amortization formula. */
function loanFromPayment(monthlyPayment: number, annualRatePct: number, years: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (monthlyPayment <= 0) return 0;
  if (r === 0) return monthlyPayment * n; // zero-interest edge case
  return monthlyPayment * ((1 - Math.pow(1 + r, -n)) / r);
}

export function computeAffordability(input: AffordInput): AffordResult {
  const { annualSalary, age, downPayment, annualRatePct, monthlyDebts, termOverrideYears } = input;
  const grossMonthlyIncome = Math.max(0, annualSalary) / 12;

  // Rent is simple and income-driven.
  const comfortableMonthlyRent = grossMonthlyIncome * RENT_COMFORT;
  const stretchMonthlyRent = grossMonthlyIncome * RENT_STRETCH;

  // Buy: find the binding DTI ceiling.
  const frontCap = grossMonthlyIncome * FRONT_END;
  const backCap = grossMonthlyIncome * BACK_END - Math.max(0, monthlyDebts);
  const bindingRatio: "front" | "back" = frontCap <= backCap ? "front" : "back";
  const maxMonthlyHousingPayment = Math.max(0, Math.min(frontCap, backCap));

  // Strip the non-P&I overhead to isolate what can service the loan.
  const maxPAndI = maxMonthlyHousingPayment * (1 - NON_PI_OVERHEAD);

  const mortgageTermYears =
    termOverrideYears != null
      ? Math.min(30, Math.max(5, Math.round(termOverrideYears)))
      : mortgageTermFromAge(age);
  const maxLoan = loanFromPayment(maxPAndI, annualRatePct, mortgageTermYears);
  const maxHomePrice = maxLoan + Math.max(0, downPayment);

  return {
    comfortableMonthlyRent,
    stretchMonthlyRent,
    maxMonthlyHousingPayment,
    maxLoan,
    maxHomePrice,
    mortgageTermYears,
    bindingRatio,
    grossMonthlyIncome,
  };
}

// ---- Gamification -------------------------------------------------------

export interface Tier {
  key: string;
  label: string;
  blurb: string;
  // Minimum home-price-to-annual-income multiple to "unlock" this tier.
  minPriceMultiple: number;
}

// Housing tiers unlocked by how many years of salary your affordable home is worth.
export const TIERS: Tier[] = [
  { key: "room", label: "A room", blurb: "A foot in the door.", minPriceMultiple: 0 },
  { key: "studio", label: "Studio", blurb: "Your own four walls.", minPriceMultiple: 1.5 },
  { key: "flat", label: "One-bed flat", blurb: "Room to breathe.", minPriceMultiple: 3 },
  { key: "house", label: "A house", blurb: "Keys to a home.", minPriceMultiple: 5 },
  { key: "family", label: "Family home", blurb: "Space for everyone.", minPriceMultiple: 8 },
  { key: "villa", label: "Villa", blurb: "Living the dream.", minPriceMultiple: 14 },
];

export function tierFor(maxHomePrice: number, annualSalary: number): Tier {
  if (annualSalary <= 0) return TIERS[0];
  const mult = maxHomePrice / annualSalary;
  let current = TIERS[0];
  for (const t of TIERS) if (mult >= t.minPriceMultiple) current = t;
  return current;
}

/**
 * Affordability Score 0–100. Blends three honest signals:
 *   • Rent burden headroom (how comfortably rent fits) — 35 pts
 *   • Buying power vs local prices (price-to-income beaten) — 45 pts
 *   • Debt drag (how much existing debt eats the budget) — 20 pts
 * Higher = housing is more within reach on this salary, in this country.
 */
export function affordabilityScore(
  result: AffordResult,
  country: Country,
  annualSalary: number
): { score: number; grade: string } {
  // 1. Buying power: affordable price as a fraction of a "typical" local home.
  //    Typical home ≈ priceToIncome × salary. If you can afford >=1×, great.
  const typicalHome = country.priceToIncome * annualSalary;
  const buyRatio = typicalHome > 0 ? result.maxHomePrice / typicalHome : 0;
  const buyPts = clamp(buyRatio, 0, 1) * 45;

  // 2. Rent headroom: comfortable rent vs a rough local 1-bed need.
  //    Use priceToIncome as a cost proxy — pricier markets need more rent.
  //    Score is just "does comfortable rent clear a reasonable bar".
  const rentHeadroom = clamp(result.comfortableMonthlyRent / (result.grossMonthlyIncome * 0.3 || 1), 0, 1);
  const rentPts = rentHeadroom * 35;

  // 3. Debt drag: penalize when back-end ratio is the binding constraint.
  const debtPts = result.bindingRatio === "front" ? 20 : 10;

  const score = Math.round(clamp(buyPts + rentPts + debtPts, 0, 100));
  return { score, grade: gradeFor(score) };
}

function gradeFor(score: number): string {
  if (score >= 90) return "A+";
  if (score >= 80) return "A";
  if (score >= 70) return "B";
  if (score >= 55) return "C";
  if (score >= 40) return "D";
  return "E";
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}
