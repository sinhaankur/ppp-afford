// The churn / true-cost engine — "see the machine".
//
// Over a holding period, who actually gets paid when you own (and sell) a home?
//   • The BANK, through interest on the mortgage.
//   • REALTORS, through commission — charged again every time the house trades.
//   • The GOVERNMENT, through land transfer tax — also charged on every trade.
//   • YOU, through equity (principal paid down + any price appreciation).
//
// The point the tool makes: the same four walls can be sold many times. The house
// produces nothing new on each trade, yet each trade pays commission + transfer tax
// again. Only the family living there changes; the institutions collecting are the
// same small set. In Canada that set is tiny — see CANADA_CONTEXT below.
//
// Sources (all cited in the UI):
//   Realtor commission ~5% total (2.5% + 2.5%): https://www.zolo.ca/blog/realtor-fees-canada
//   Ontario land transfer tax brackets: https://www.ratehub.ca/land-transfer-tax-toronto
//   Big-6 mortgage share ~70% all-in / 93% of bank-held (RBC 26%), OSFI:
//     https://wowa.ca/mortgage-lenders-canada

export interface ChurnInput {
  homePrice: number; // purchase price, local currency
  loanAmount: number; // mortgage principal
  annualRatePct: number; // mortgage interest rate
  termYears: number; // amortization
  holdingYears: number; // how long before you sell
  annualAppreciationPct: number; // assumed price growth
  commissionPct: number; // realtor commission on a sale (e.g. 5)
  transferTaxPct: number; // effective land transfer tax on a purchase (e.g. 3)
}

export interface ChurnResult {
  interestPaid: number; // to the bank, over the holding period
  principalPaid: number; // your equity from paying down the loan
  commissionPaid: number; // realtor, on the eventual sale
  transferTaxPaid: number; // government, on your purchase
  appreciation: number; // paper gain from price growth over the hold
  equityToYou: number; // principal + appreciation − selling costs
  extractedBySystem: number; // interest + commission + transfer tax
  salePrice: number;
  // Churn: if a house is held `holdingYears` and the typical life of a home is,
  // say, 75 years, it trades ~ (75 / holdingYears) times. Each trade re-charges
  // commission + transfer tax on the (appreciating) price.
  tradesPerLifetime: number;
  lifetimeChurnCost: number; // commission + transfer tax summed across those trades
}

/** Interest + principal paid over the first `holdingYears` of an amortizing loan. */
function amortizeOverHold(
  loan: number,
  annualRatePct: number,
  termYears: number,
  holdingYears: number
): { interest: number; principal: number } {
  const n = termYears * 12;
  const held = Math.min(holdingYears, termYears) * 12;
  const r = annualRatePct / 100 / 12;
  if (loan <= 0) return { interest: 0, principal: 0 };

  const monthly =
    r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));

  let balance = loan;
  let interest = 0;
  let principal = 0;
  for (let m = 0; m < held; m++) {
    const intPortion = balance * r;
    const principalPortion = monthly - intPortion;
    interest += intPortion;
    principal += principalPortion;
    balance -= principalPortion;
    if (balance < 0) balance = 0;
  }
  return { interest, principal };
}

const TYPICAL_HOME_LIFETIME_YEARS = 75;

export function computeChurn(input: ChurnInput): ChurnResult {
  const {
    homePrice,
    loanAmount,
    annualRatePct,
    termYears,
    holdingYears,
    annualAppreciationPct,
    commissionPct,
    transferTaxPct,
  } = input;

  const { interest, principal } = amortizeOverHold(
    loanAmount,
    annualRatePct,
    termYears,
    holdingYears
  );

  const salePrice = homePrice * Math.pow(1 + annualAppreciationPct / 100, holdingYears);
  const appreciation = salePrice - homePrice;

  const transferTaxPaid = homePrice * (transferTaxPct / 100);
  const commissionPaid = salePrice * (commissionPct / 100);

  const extractedBySystem = interest + commissionPaid + transferTaxPaid;
  const equityToYou = principal + appreciation - commissionPaid;

  // Lifetime churn: how many times this same house changes hands, and the total
  // commission + transfer tax that get re-charged each time (prices compounding).
  const tradesPerLifetime = Math.max(1, Math.round(TYPICAL_HOME_LIFETIME_YEARS / holdingYears));
  let lifetimeChurnCost = 0;
  let price = homePrice;
  for (let i = 0; i < tradesPerLifetime; i++) {
    lifetimeChurnCost += price * (transferTaxPct / 100); // buyer pays transfer tax
    const sale = price * Math.pow(1 + annualAppreciationPct / 100, holdingYears);
    lifetimeChurnCost += sale * (commissionPct / 100); // seller pays commission
    price = sale; // next buyer starts from the higher price
  }

  return {
    interestPaid: interest,
    principalPaid: principal,
    commissionPaid,
    transferTaxPaid,
    appreciation,
    equityToYou,
    extractedBySystem,
    salePrice,
    tradesPerLifetime,
    lifetimeChurnCost,
  };
}

// Country lending context — makes "the bank" concrete, and explains fixed vs variable.
export interface LendingContext {
  concentrationNote: string;
  fixedVariableNote: string;
  economyNote: string;
}

export const CANADA_CONTEXT: LendingContext = {
  concentrationNote:
    "In Canada the Big Six banks hold ~70% of all mortgages (RBC alone ~26%) — " +
    "93% of bank-held mortgages. The lender, the branch, the realtor board are a " +
    "small, repeating set. Across every sale of the same house, only the family changes.",
  fixedVariableNote:
    "Fixed rate: locked for the term (usually 5 years) — predictable, but you pay a " +
    "premium for the bank taking the rate risk. Variable rate: moves with the central " +
    "bank's policy rate — cheaper when rates fall, punishing when they rise. Either way " +
    "the bank prices in its margin; the question is only who carries the uncertainty.",
  economyNote:
    "A country's economy sets the floor: the central-bank policy rate drives mortgage " +
    "rates, inflation erodes or inflates what you owe, and the currency's purchasing power " +
    "(PPP) decides what your salary is really worth. A 6% rate in a 2%-inflation economy is " +
    "very different from 6% in a 20%-inflation one.",
};
