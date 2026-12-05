// Rent now vs. own later — the honest current-expense-vs-future-expense engine.
//
// Pure functions, no React, no I/O. Answers three questions:
//   1. What do I pay NOW, renting?  (one number, driven by current rent + rent growth)
//   2. What would I pay in the FUTURE, owning?  (mortgage P&I + property tax +
//      insurance + maintenance — the all-in cost, not just the mortgage)
//   3. When — if ever — does owning become the cheaper life?  (the break-even year,
//      counting the down payment and selling/buying frictions, not just monthly cash)
//
// It is deliberately NOT a sales pitch for ownership. If renting stays cheaper for
// the whole horizon, it says so. And it surfaces the real squeeze: the home you can
// actually CARRY on this salary vs. the home you want, when the market won't fall to
// meet you.
//
// Refs:
//   NYT rent-vs-buy methodology (opportunity cost of the down payment, all-in costs):
//     https://www.nytimes.com/interactive/2014/upshot/buy-rent-calculator.html
//   CFPB on the true cost of owning (taxes, insurance, upkeep beyond the mortgage):
//     https://www.consumerfinance.gov/

export interface RentVsOwnInput {
  // Current situation (renting)
  currentMonthlyRent: number; // what you pay today
  annualRentGrowthPct: number; // how fast rent rises (CPI-ish, 2–5% typical)

  // The home you'd buy
  homePrice: number; // the price of the home you're considering
  downPayment: number; // cash you'd put down
  annualRatePct: number; // mortgage rate, %
  termYears: number; // mortgage length (from age, via the affordability engine)

  // Ongoing ownership costs, as annual % of home value (indicative, editable)
  propertyTaxPct: number; // e.g. 1.0
  insurancePct: number; // e.g. 0.4
  maintenancePct: number; // e.g. 1.0 — the "1% rule" for upkeep

  // Market + money assumptions
  annualAppreciationPct: number; // how fast the home's value grows
  investmentReturnPct: number; // what the down payment could earn if invested instead

  // How long you'd stay before selling
  horizonYears: number;

  // Frictions
  buyCostPct: number; // transfer tax / legal on purchase, % of price
  sellCostPct: number; // realtor commission + fees on sale, % of price
}

export interface YearPoint {
  year: number;
  cumulativeRent: number; // total spent renting through this year
  cumulativeOwn: number; // true cost of owning through this year (net of equity built)
}

export interface RentVsOwnResult {
  // Monthly snapshots (year 1)
  monthlyRentNow: number;
  monthlyOwnNow: number; // P&I + tax + insurance + maintenance, year 1
  ownBreakdown: {
    principalInterest: number;
    propertyTax: number;
    insurance: number;
    maintenance: number;
  };
  monthlyGap: number; // own − rent, year 1 (positive = owning costs more up front)

  // The long game
  series: YearPoint[]; // cumulative cost curves, year by year
  breakEvenYear: number | null; // first year owning's true cost ≤ renting's (null = never in horizon)
  loanAmount: number;

  // At the horizon
  horizonRentTotal: number;
  horizonOwnTrueCost: number;
  verdict: "own" | "rent" | "close"; // honest call at the chosen horizon
}

/** Level monthly mortgage payment (standard amortization). */
export function monthlyMortgage(loan: number, annualRatePct: number, years: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (loan <= 0 || n <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

/** Remaining loan balance after `monthsPaid` months. */
function balanceAfter(loan: number, annualRatePct: number, years: number, monthsPaid: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  const m = Math.min(monthsPaid, n);
  if (loan <= 0) return 0;
  if (r === 0) return Math.max(0, loan - (loan / n) * m);
  const pmt = monthlyMortgage(loan, annualRatePct, years);
  const bal = loan * Math.pow(1 + r, m) - pmt * ((Math.pow(1 + r, m) - 1) / r);
  return Math.max(0, bal);
}

export function computeRentVsOwn(input: RentVsOwnInput): RentVsOwnResult {
  const loanAmount = Math.max(0, input.homePrice - input.downPayment);
  const pi = monthlyMortgage(loanAmount, input.annualRatePct, input.termYears);

  const tax1 = (input.homePrice * input.propertyTaxPct) / 100 / 12;
  const ins1 = (input.homePrice * input.insurancePct) / 100 / 12;
  const maint1 = (input.homePrice * input.maintenancePct) / 100 / 12;

  const monthlyOwnNow = pi + tax1 + ins1 + maint1;
  const monthlyRentNow = Math.max(0, input.currentMonthlyRent);

  // Build the cumulative curves year by year.
  //   Renting total = sum of rent paid (rent grows each year).
  //   Owning true cost = down payment + buy cost + all payments made − equity
  //     recovered at a sale (home value − selling cost − remaining loan),
  //     minus the opportunity cost of not investing the down payment.
  // We compare like-for-like: both sides are "cash you are out of pocket if you
  // walked away at the end of year Y".
  const series: YearPoint[] = [];
  let cumulativeRent = 0;
  let cumulativeOwnCash =
    input.downPayment + (input.homePrice * input.buyCostPct) / 100; // up-front cash to own

  let breakEvenYear: number | null = null;

  for (let y = 1; y <= input.horizonYears; y++) {
    // Rent for this year (grows annually).
    const rentThisYear =
      monthlyRentNow * 12 * Math.pow(1 + input.annualRentGrowthPct / 100, y - 1);
    cumulativeRent += rentThisYear;

    // Ownership cash out this year: 12 × (P&I + tax + ins + maint),
    // where tax/ins/maint scale with the home's appreciating value.
    const homeVal = input.homePrice * Math.pow(1 + input.annualAppreciationPct / 100, y);
    const taxY = (homeVal * input.propertyTaxPct) / 100;
    const insY = (homeVal * input.insurancePct) / 100;
    const maintY = (homeVal * input.maintenancePct) / 100;
    cumulativeOwnCash += pi * 12 + taxY + insY + maintY;

    // Opportunity cost: the down payment, had it been invested, would have grown.
    // The foregone growth is a real cost of owning.
    const investedDown =
      input.downPayment * (Math.pow(1 + input.investmentReturnPct / 100, y) - 1);

    // If you SOLD at the end of year y, you'd recover equity:
    //   sale proceeds (value − selling cost) − remaining loan balance.
    const remaining = balanceAfter(loanAmount, input.annualRatePct, input.termYears, y * 12);
    const saleProceeds = homeVal * (1 - input.sellCostPct / 100);
    const equityRecovered = Math.max(0, saleProceeds - remaining);

    // True net cost of having owned through year y.
    const cumulativeOwnTrue = cumulativeOwnCash + investedDown - equityRecovered;

    series.push({ year: y, cumulativeRent, cumulativeOwn: cumulativeOwnTrue });

    if (breakEvenYear === null && cumulativeOwnTrue <= cumulativeRent) {
      breakEvenYear = y;
    }
  }

  const last = series[series.length - 1] ?? { cumulativeRent: 0, cumulativeOwn: 0 };
  const diff = last.cumulativeOwn - last.cumulativeRent;
  const scale = Math.max(1, last.cumulativeRent);
  let verdict: "own" | "rent" | "close";
  if (diff < -0.05 * scale) verdict = "own";
  else if (diff > 0.05 * scale) verdict = "rent";
  else verdict = "close";

  return {
    monthlyRentNow,
    monthlyOwnNow,
    ownBreakdown: { principalInterest: pi, propertyTax: tax1, insurance: ins1, maintenance: maint1 },
    monthlyGap: monthlyOwnNow - monthlyRentNow,
    series,
    breakEvenYear,
    loanAmount,
    horizonRentTotal: last.cumulativeRent,
    horizonOwnTrueCost: last.cumulativeOwn,
    verdict,
  };
}

// ---- The squeeze: what you can carry vs. the home you actually want ---------
//
// The honest, uncomfortable part. Your salary caps the loan you can service. If the
// home you want costs more than that cap and the market won't fall, the gap is the
// real story — and it tells you how much more down payment, salary, or years you'd
// need to close it.

export interface SqueezeInput {
  maxHomePrice: number; // what the 28/36 rule says you can carry (from affordability engine)
  desiredHomePrice: number; // the home you actually want
  annualSalary: number;
  annualRatePct: number;
  termYears: number;
  downPayment: number;
}

export interface SqueezeResult {
  gap: number; // desired − affordable (positive = out of reach)
  reachable: boolean;
  gapAsSalaryYears: number; // the gap expressed in years of gross salary
  extraDownNeeded: number; // extra cash down that would close the gap
  extraSalaryNeeded: number; // extra annual salary that would close the gap (via bigger loan)
  message: string;
}

export function computeSqueeze(input: SqueezeInput): SqueezeResult {
  const gap = input.desiredHomePrice - input.maxHomePrice;
  const reachable = gap <= 0;
  const gapAsSalaryYears = input.annualSalary > 0 ? Math.max(0, gap) / input.annualSalary : 0;

  // Closing the gap purely with more cash down: every extra $ of down payment
  // adds ~$1 of price you can pay, so the extra needed ≈ the gap.
  const extraDownNeeded = Math.max(0, gap);

  // Closing it with salary: the max loan scales roughly linearly with income under
  // the 28/36 rule, so the salary multiple needed ≈ current salary × (desired loan /
  // affordable loan). We express the extra income required.
  const affordableLoan = Math.max(1, input.maxHomePrice - input.downPayment);
  const desiredLoan = Math.max(0, input.desiredHomePrice - input.downPayment);
  const salaryMultiple = desiredLoan / affordableLoan;
  const extraSalaryNeeded = Math.max(0, input.annualSalary * salaryMultiple - input.annualSalary);

  let message: string;
  if (reachable) {
    message = "The home you want is within what your salary can carry. Rare air — hold it.";
  } else if (gapAsSalaryYears < 1) {
    message =
      "Just out of reach. A little more saved down payment — or a small raise — closes it.";
  } else if (gapAsSalaryYears < 3) {
    message =
      "The home you want is a few years of salary beyond what you can carry. The market isn't meeting you halfway.";
  } else {
    message =
      "The gap is wide. On this salary, at these prices, the home you want is a different life away — not a down-payment away. Renting may be the rational call, not the fallback.";
  }

  return { gap, reachable, gapAsSalaryYears, extraDownNeeded, extraSalaryNeeded, message };
}
