// Bank economics — how a bank actually makes money on an interest rate.
//
// The rest of the app answers "where does MY money go". This engine answers the
// companion question nobody explains plainly: how does the BANK earn on the gap
// between the rate it pays you and the rate it charges you — and how does lending
// quietly create most of the money in the economy in the first place.
//
// Four ideas, each a pure function so the UI can show the working:
//   1. THE SPREAD / net interest margin — borrow cheap, lend dear; the gap is profit.
//   2. MONEY CREATION / fractional reserve — a loan doesn't lend out savings, it
//      writes new deposits into existence; reserves cap how far that goes.
//   3. COMPOUNDING / amortization — why a 6% loan costs so much more than 6%, and
//      how little of an early payment is yours.
//   4. CENTRAL-BANK PASSTHROUGH — the policy rate sets the floor; deposit and loan
//      rates are built on top of it with a margin each side.
//
// Plus an EDGE CASES layer: the places the tidy story breaks (negative rates,
// inverted/zero spread, high inflation, interest-only, floating resets, defaults,
// reserve extremes). Each edge case is computed, not asserted, so the numbers move.
//
// No React, no I/O. Everything indicative + educational, not advice.

// ── 1. The spread / net interest margin ────────────────────────────────────────

export interface SpreadInput {
  depositRatePct: number; // what the bank pays savers
  loanRatePct: number; // what the bank charges borrowers (your mortgage)
  policyRatePct: number; // the central bank's rate — the bank's own cost of funds
  bookSize: number; // the size of the loan book this is applied to (e.g. your loan)
}

export interface SpreadResult {
  grossSpreadPct: number; // loan − deposit, the headline gap
  fundingEdgePct: number; // how far below policy the bank funds via cheap deposits
  netInterestMarginPct: number; // the honest margin: loan − blended cost of funds
  annualProfitOnBook: number; // NIM × book — what the bank earns a year on this money
  // Where every unit of the loan rate goes, as components that sum to the loan rate.
  components: { key: string; label: string; pct: number; note: string }[];
  inverted: boolean; // deposit ≥ loan: the spread has flipped (an edge case)
}

export function computeSpread(input: SpreadInput): SpreadResult {
  const { depositRatePct, loanRatePct, policyRatePct, bookSize } = input;

  const grossSpreadPct = loanRatePct - depositRatePct;

  // Banks don't fund a loan purely from deposits — they blend cheap deposits with
  // money borrowed at (around) the policy rate. We model the blended cost of funds
  // as sitting between the deposit rate and the policy rate. Deposits are "sticky"
  // and cheap, so we weight them 65/35 — indicative, not a claim about any one bank.
  const blendedCostPct = depositRatePct * 0.65 + policyRatePct * 0.35;
  const netInterestMarginPct = loanRatePct - blendedCostPct;
  const fundingEdgePct = policyRatePct - depositRatePct; // deposits below policy = free money

  const annualProfitOnBook = (netInterestMarginPct / 100) * Math.max(0, bookSize);

  // Decompose the loan rate into the pieces the bank is really charging for. These
  // sum back to the loan rate so the bar always adds up.
  const costOfFunds = Math.max(0, blendedCostPct);
  const marginRemainder = Math.max(0, loanRatePct - costOfFunds);
  // Of the margin, split a conventional slice to credit-risk (defaults) and ops vs
  // the bank's actual retained profit. Indicative weights.
  const riskAndOps = marginRemainder * 0.45;
  const profit = marginRemainder - riskAndOps;

  const components = [
    {
      key: "funds",
      label: "Cost of funds",
      pct: round2(costOfFunds),
      note: "What the bank pays to get the money — your neighbour's deposits plus borrowing near the policy rate.",
    },
    {
      key: "risk",
      label: "Risk + running costs",
      pct: round2(riskAndOps),
      note: "A buffer for loans that default, plus staff, branches and compliance.",
    },
    {
      key: "profit",
      label: "The bank's margin",
      pct: round2(profit),
      note: "What's left over — the reason the loan was made. On a mortgage book this is most of bank profit.",
    },
  ];

  return {
    grossSpreadPct: round2(grossSpreadPct),
    fundingEdgePct: round2(fundingEdgePct),
    netInterestMarginPct: round2(netInterestMarginPct),
    annualProfitOnBook,
    components,
    inverted: depositRatePct >= loanRatePct,
  };
}

// ── 2. Money creation / fractional reserve ──────────────────────────────────────

export interface MoneyCreationInput {
  initialDeposit: number; // a first deposit entering the banking system
  reserveRatioPct: number; // fraction a bank must hold back (e.g. 10 → keep 10%)
  rounds?: number; // how many relending rounds to simulate for the visual
}

export interface MoneyCreationResult {
  reserveRatioPct: number;
  moneyMultiplier: number; // 1 / reserve ratio — the theoretical ceiling
  totalMoneySupply: number; // where the series converges
  newMoneyCreated: number; // total − the original deposit
  rounds: { round: number; deposit: number; loaned: number; held: number; cumulative: number }[];
}

export function computeMoneyCreation(input: MoneyCreationInput): MoneyCreationResult {
  const reserve = clamp(input.reserveRatioPct, 0.01, 100) / 100; // never divide by zero
  const lendOut = 1 - reserve;
  const rounds = input.rounds ?? 8;

  const series: MoneyCreationResult["rounds"] = [];
  let deposit = Math.max(0, input.initialDeposit);
  let cumulative = 0;
  for (let i = 0; i < rounds; i++) {
    const held = deposit * reserve;
    const loaned = deposit * lendOut;
    cumulative += deposit;
    series.push({
      round: i + 1,
      deposit: deposit,
      loaned,
      held,
      cumulative,
    });
    deposit = loaned; // the loan is spent and redeposited, becoming the next deposit
  }

  const moneyMultiplier = 1 / reserve;
  const totalMoneySupply = input.initialDeposit * moneyMultiplier; // geometric-series limit
  const newMoneyCreated = totalMoneySupply - input.initialDeposit;

  return {
    reserveRatioPct: round2(reserve * 100),
    moneyMultiplier: round2(moneyMultiplier),
    totalMoneySupply,
    newMoneyCreated,
    rounds: series,
  };
}

// ── 3. Compounding / amortization — what the rate costs you ─────────────────────

export interface AmortInput {
  loan: number;
  annualRatePct: number;
  termYears: number;
}

export interface AmortResult {
  monthlyPayment: number;
  totalPaid: number;
  totalInterest: number;
  interestAsMultipleOfLoan: number; // total interest ÷ loan — "you pay the house X times"
  // Year-1 vs final-year split, to show how the interest/principal mix flips.
  firstMonthInterest: number;
  firstMonthPrincipal: number;
  firstMonthInterestSharePct: number; // how much of payment #1 is pure interest
  // A sampled curve (one point per year) for the stacked interest-vs-principal chart.
  yearly: { year: number; interest: number; principal: number; balance: number }[];
}

export function computeAmortization(input: AmortInput): AmortResult {
  const { loan, termYears } = input;
  const n = Math.max(1, Math.round(termYears * 12));
  const r = input.annualRatePct / 100 / 12;

  const monthlyPayment =
    r === 0 ? loan / n : (loan * r) / (1 - Math.pow(1 + r, -n));

  let balance = loan;
  let totalInterest = 0;
  const yearly: AmortResult["yearly"] = [];
  let yrInterest = 0;
  let yrPrincipal = 0;
  let firstMonthInterest = 0;
  let firstMonthPrincipal = 0;

  for (let m = 1; m <= n; m++) {
    const interest = balance * r;
    const principal = Math.min(balance, monthlyPayment - interest);
    balance -= principal;
    if (balance < 0) balance = 0;
    totalInterest += interest;
    yrInterest += interest;
    yrPrincipal += principal;
    if (m === 1) {
      firstMonthInterest = interest;
      firstMonthPrincipal = principal;
    }
    if (m % 12 === 0 || m === n) {
      yearly.push({
        year: Math.ceil(m / 12),
        interest: yrInterest,
        principal: yrPrincipal,
        balance,
      });
      yrInterest = 0;
      yrPrincipal = 0;
    }
  }

  const totalPaid = monthlyPayment * n;
  const firstPmt = firstMonthInterest + firstMonthPrincipal || 1;

  return {
    monthlyPayment,
    totalPaid,
    totalInterest,
    interestAsMultipleOfLoan: loan > 0 ? totalInterest / loan : 0,
    firstMonthInterest,
    firstMonthPrincipal,
    firstMonthInterestSharePct: round2((firstMonthInterest / firstPmt) * 100),
    yearly,
  };
}

// ── 4. Central-bank passthrough ─────────────────────────────────────────────────

export interface PassthroughInput {
  policyRatePct: number; // the central bank's rate
  depositSpreadPct?: number; // how far BELOW policy a saver is paid (bank keeps it)
  loanSpreadPct?: number; // how far ABOVE policy a borrower is charged
}

export interface PassthroughResult {
  policyRatePct: number;
  depositRatePct: number; // what the saver gets
  loanRatePct: number; // what the borrower pays
  bankTakePct: number; // loan − deposit, the slice the bank keeps on both sides
  // The ladder from policy up to the loan rate, as labelled rungs.
  ladder: { key: string; label: string; ratePct: number; note: string }[];
}

export function computePassthrough(input: PassthroughInput): PassthroughResult {
  const policy = input.policyRatePct;
  const depositSpread = input.depositSpreadPct ?? 1.5; // savers paid ~1.5pt under policy
  const loanSpread = input.loanSpreadPct ?? 2.0; // borrowers charged ~2pt over policy

  const depositRatePct = Math.max(0, policy - depositSpread);
  const loanRatePct = policy + loanSpread;
  const bankTakePct = loanRatePct - depositRatePct;

  const ladder = [
    {
      key: "deposit",
      label: "Saver is paid",
      ratePct: round2(depositRatePct),
      note: "Below the policy rate — the bank already earns on your savings by paying you less than money is worth.",
    },
    {
      key: "policy",
      label: "Central-bank policy rate",
      ratePct: round2(policy),
      note: "The floor the whole ladder is built on. Raise it and both rates move; it's the one lever a country pulls.",
    },
    {
      key: "loan",
      label: "Borrower pays",
      ratePct: round2(loanRatePct),
      note: "Above the policy rate — the bank's cost plus its margin. This is your mortgage rate.",
    },
  ];

  return {
    policyRatePct: round2(policy),
    depositRatePct: round2(depositRatePct),
    loanRatePct: round2(loanRatePct),
    bankTakePct: round2(bankTakePct),
    ladder,
  };
}

// ── Who sets your rate — the decision chain ─────────────────────────────────────
//
// Nobody decides your rate in one place. It's a chain: an unelected central-bank
// committee sets a floor (to hit an inflation target), the bond market prices a bet on
// future inflation on top, your bank stacks its funding cost + risk + profit, and your
// own profile nudges it last. This decomposes the loan rate into those real links so
// the "who and why" is concrete, not hand-wavy.

export interface RateChainInput {
  policyRatePct: number; // the central bank's floor
  loanRatePct: number; // the rate the borrower actually pays
  inflationTargetPct?: number; // the mandate the committee is aiming at (usually 2%)
}

export interface RateChainLink {
  key: string;
  who: string; // the decider
  elected: boolean; // are they accountable to a vote?
  addsPct: number; // how much this link adds to the rate (can be shown as a step)
  cumulativePct: number; // the running rate after this link
  basis: string; // on WHAT basis they decide
}

export interface RateChainResult {
  inflationTargetPct: number;
  links: RateChainLink[];
  loanRatePct: number;
}

export function computeRateChain(input: RateChainInput): RateChainResult {
  const target = input.inflationTargetPct ?? 2;
  const policy = input.policyRatePct;
  const loan = input.loanRatePct;

  // Split the gap between policy and loan into a market-bet slice and the bank's stack.
  // The market (bond yields) typically carries roughly half of the over-policy spread
  // as its inflation/term bet; the bank's funding+risk+profit carries the rest, with a
  // last small slice attributed to the individual borrower's profile. Indicative.
  const overPolicy = Math.max(0, loan - policy);
  const marketBet = round2(overPolicy * 0.45);
  const bankStack = round2(overPolicy * 0.4);
  const yourProfile = round2(overPolicy - marketBet - bankStack);

  let cum = 0;
  const links: RateChainLink[] = [];
  const push = (l: Omit<RateChainLink, "cumulativePct">) => {
    cum = round2(cum + l.addsPct);
    links.push({ ...l, cumulativePct: cum });
  };

  push({
    key: "central-bank",
    who: "The central bank",
    elected: false,
    addsPct: round2(policy),
    basis:
      `An unelected committee sets this floor on fixed dates, with one legal job: keep ` +
      `inflation near ${target}%. When prices rise, they raise the rate to make borrowing ` +
      `hurt, cool spending, and pull inflation back down. Your payment pain is the tool.`,
  });
  push({
    key: "bond-market",
    who: "The bond market",
    elected: false,
    addsPct: marketBet,
    basis:
      `Fixed rates track government bond yields — set by millions of traders betting on ` +
      `future inflation, not by the central bank directly. If they expect prices to run ` +
      `hot for years, this slice widens before any official rate even moves.`,
  });
  push({
    key: "your-bank",
    who: "Your bank",
    elected: false,
    addsPct: bankStack,
    basis:
      `On top it stacks its own cost of funds, a buffer for loans that default, running ` +
      `costs, and profit. This is the margin the whole business runs on — and it widens ` +
      `in a downturn exactly when borrowing is hardest.`,
  });
  push({
    key: "you",
    who: "You",
    elected: false,
    addsPct: yourProfile,
    basis:
      `The last nudge is personal: credit score, down payment, income stability and ` +
      `residency status. Two people borrowing the same amount on the same day can get ` +
      `different rates — this slice is the difference.`,
  });

  return { inflationTargetPct: target, links, loanRatePct: round2(cum) };
}

// ── Rate shock — why a small % move is a big deal ───────────────────────────────
//
// Interest is charged on the WHOLE balance, so a couple of points swings the payment
// far more than the number suggests. This computes the monthly + lifetime cost at any
// rate against a baseline, so the borrower sees the shock on THEIR own loan.

export interface RateShockPoint {
  ratePct: number;
  monthly: number;
  totalInterest: number;
  totalPaid: number;
  deltaMonthlyVsBase: number; // extra per month vs the baseline rate
  deltaYearlyVsBase: number;
  deltaMonthlyPct: number; // how much bigger the payment is, as a %
}

export function computeRateShock(
  loan: number,
  termYears: number,
  ratePct: number,
  baselineRatePct: number
): RateShockPoint {
  const at = (r: number) => computeAmortization({ loan, annualRatePct: r, termYears });
  const here = at(ratePct);
  const base = at(baselineRatePct);
  const deltaMonthly = here.monthlyPayment - base.monthlyPayment;
  return {
    ratePct,
    monthly: here.monthlyPayment,
    totalInterest: here.totalInterest,
    totalPaid: here.totalPaid,
    deltaMonthlyVsBase: deltaMonthly,
    deltaYearlyVsBase: deltaMonthly * 12,
    deltaMonthlyPct:
      base.monthlyPayment > 0 ? (deltaMonthly / base.monthlyPayment) * 100 : 0,
  };
}

// ── Edge cases — where the tidy story bends ─────────────────────────────────────
//
// Each case is evaluated against the live inputs so the explanation is TRUE for the
// numbers currently on screen, not a generic footnote. `active` flags the ones that
// apply right now; the UI can surface those first.

export interface EdgeCaseInput {
  depositRatePct: number;
  loanRatePct: number;
  policyRatePct: number;
  inflationPct: number;
  reserveRatioPct: number;
}

export interface EdgeCase {
  key: string;
  title: string;
  active: boolean;
  body: string;
}

export function computeEdgeCases(input: EdgeCaseInput): EdgeCase[] {
  const { depositRatePct, loanRatePct, policyRatePct, inflationPct, reserveRatioPct } = input;
  const realLoanRate = loanRatePct - inflationPct;
  const spread = loanRatePct - depositRatePct;

  const cases: EdgeCase[] = [
    {
      key: "negative",
      title: "Negative rates — paying to hold money",
      active: policyRatePct < 0 || depositRatePct < 0,
      body:
        `When a central bank cuts below zero (Japan 2016–24, the Eurozone 2014–22), the ` +
        `floor of the ladder goes negative. Banks can be charged to park reserves, and the ` +
        `odd saver is effectively charged to keep money in the bank. The spread still has to ` +
        `be positive for a bank to survive, so lending rates rarely follow all the way down.`,
    },
    {
      key: "inverted",
      title: "Inverted spread — paying savers more than borrowers",
      active: spread <= 0,
      body:
        `Here deposit ${fmtPct(depositRatePct)} ≥ loan ${fmtPct(loanRatePct)}, so the headline ` +
        `spread is ${fmtPct(spread)}. A bank can't run on that for long — it only happens in ` +
        `teaser promotions, or briefly when short-term funding costs spike above the rates on ` +
        `existing fixed loans. It's the warning light that a lender is losing money on the book.`,
    },
    {
      key: "real-rate",
      title: "Inflation — the real rate can be negative while the sticker looks high",
      active: realLoanRate < 0,
      body:
        `A ${fmtPct(loanRatePct)} loan in ${fmtPct(inflationPct)} inflation has a REAL rate of ` +
        `${fmtPct(realLoanRate)} — the money you repay is worth less than the money you borrowed, ` +
        `so inflation is quietly paying down your debt. This is why a high headline rate in a ` +
        `high-inflation economy (Türkiye, Argentina) is not the same burden as the same number in ` +
        `a 2%-inflation one. The bank knows this too and prices it in.`,
    },
    {
      key: "high-inflation",
      title: "High inflation — the number stops meaning what you think",
      active: inflationPct >= 15,
      body:
        `At ${fmtPct(inflationPct)} inflation, rates swing wildly and fixed long-term mortgages ` +
        `barely exist — lenders won't lock a price when money is losing value this fast. Lending ` +
        `goes short-term, floating, or indexed, and the "rate" is really a bet on next year's ` +
        `inflation. The spread survives; the certainty doesn't.`,
    },
    {
      key: "floating-reset",
      title: "Floating-rate reset — the spread stays, your payment doesn't",
      active: true,
      body:
        `On a variable or short-fixed loan, the bank's margin over the policy rate is roughly ` +
        `fixed, but the policy rate underneath it moves. When it rises, your payment rises with it ` +
        `and the bank's margin is untouched — you carry the rate risk. Lock a long fixed rate and ` +
        `the bank carries it, which is exactly why a fixed rate is priced higher.`,
    },
    {
      key: "default",
      title: "Default & write-off — the risk slice earns its keep",
      active: true,
      body:
        `The "risk + running costs" slice of the rate is a pooled buffer: most borrowers over-pay a ` +
        `little so the bank survives the few who don't repay. In a downturn write-offs spike, the ` +
        `buffer is spent, and the bank widens spreads on NEW loans to rebuild it — which is why your ` +
        `rate can rise even when the policy rate hasn't, right when borrowing is hardest.`,
    },
    {
      key: "reserve-extreme",
      title: "Reserve ratio extremes — the multiplier runs hot or cold",
      active: reserveRatioPct <= 2 || reserveRatioPct >= 25,
      body:
        `At a ${fmtPct(reserveRatioPct)} reserve ratio the money multiplier is about ` +
        `${round2(1 / clampFrac(reserveRatioPct))}×. Push reserves toward zero (as several ` +
        `countries now do, steering with interest on reserves instead) and the textbook multiplier ` +
        `blows up — in practice lending is capped by capital rules and demand, not a hard reserve ` +
        `ratio. Push reserves very high and credit chokes. The ceiling is real; the simple formula ` +
        `is a teaching tool, not the whole machine.`,
    },
  ];

  return cases;
}

// ── small helpers ───────────────────────────────────────────────────────────────

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}
function clampFrac(reserveRatioPct: number): number {
  return clamp(reserveRatioPct, 0.1, 100) / 100;
}
function fmtPct(n: number): string {
  return `${round2(n)}%`;
}
