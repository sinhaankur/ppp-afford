// House Analysis — drill down ONE specific property, to rent or to buy.
//
// This is the "paste a listing" engine. You open HouseSigma / Zillow / Realtor.ca
// yourself, copy the numbers off a real listing (price or rent, taxes, condo fee,
// the portal's estimated value), and this breaks down every factor as honestly as
// we can — then, for the ones the system gets wrong, shows how it SHOULD be.
//
// Pure functions. No React, no I/O, no scraping. ToS-safe by construction: we never
// log into or embed a portal — you bring the numbers, we do the math.
//
// Every factor is drilled down the same way:
//   • what you actually pay (IS)
//   • why it is that number
//   • what it would be if the system measured the right thing (SHOULD-BE), where
//     there's a defensible "should" — most sharply for property tax vs lived risk.
//
// Refs (indicative, cited in the UI):
//   CFPB — the true cost of owning beyond principal & interest:
//     https://www.consumerfinance.gov/
//   III — why home-insurance premiums rise (claims, rebuild cost, catastrophe):
//     https://www.iii.org/
//   Property-tax assessment basis (ad valorem — tracks VALUE, not risk): widely
//     documented; the mismatch with lived risk is the core argument of this app.

import { CrimeLevel, CRIME_LABELS, crimeInsuranceMultiplier } from "./cost-pressures";

export type Mode = "buy" | "rent";

// Sources behind the "how it should be" claims — this app never asserts a should-be
// without something to point at. The arguments are normative (what a fair system
// would do), but the facts they rest on are sourced and linked in the UI.
export interface Source {
  label: string;
  url: string;
}
export const SOURCES: Record<string, Source> = {
  propertyTaxAdValorem: {
    label: "Property tax is ad valorem — levied on assessed VALUE, not lived risk (Investopedia / Lincoln Institute)",
    url: "https://www.lincolninst.edu/publications/policy-focus-reports/property-tax-circuit-breaker",
  },
  insuranceRisk: {
    label: "Insurers price on risk — crime, catastrophe exposure and rebuild cost drive premiums up (Insurance Information Institute)",
    url: "https://www.iii.org/article/what-determines-the-price-of-my-homeowners-insurance-policy",
  },
  trueCostOwning: {
    label: "The true cost of owning is more than principal & interest — taxes, insurance, upkeep (CFPB)",
    url: "https://www.consumerfinance.gov/owning-a-home/",
  },
  variableRateRisk: {
    label: "Variable-rate mortgages re-price with the policy rate; payment/renewal shock is a documented risk (Bank of Canada)",
    url: "https://www.bankofcanada.ca/2024/05/financial-stability-report-2024/",
  },
  foreignBuyer: {
    label: "Canada's ban on foreign home-buying + non-resident down-payment and tax rules (Government of Canada / CMHC)",
    url: "https://www.canada.ca/en/department-finance/news/2024/02/the-federal-government-extends-the-ban-on-foreign-ownership-of-canadian-housing.html",
  },
  newcomerMortgage: {
    label: "Newcomer mortgage programs: down-payment and credit-history requirements (CMHC)",
    url: "https://www.cmhc-schl.gc.ca/consumers/home-buying/buying-guides/newcomers-guide-renting-buying-home-canada",
  },
  circuitBreaker: {
    label: "Property-tax 'circuit breakers' already relieve tax by ability-to-pay — precedent for fairness adjustments (Lincoln Institute)",
    url: "https://www.lincolninst.edu/publications/policy-focus-reports/property-tax-circuit-breaker",
  },
};

// Residency status changes the loan — most sharply in Canada, but the pattern holds
// widely: citizens/PRs get the best rates and lowest down payments; newcomers with a
// short credit history pay a premium and put more down; non-residents / temporary
// status face the steepest down payments, the fewest lenders, and foreign-buyer taxes
// or bans. These are INDICATIVE rules of thumb (Canada 2024–25 as the anchor), shown
// as editable adjustments, not a lender quote.
export type Residency = "citizen" | "pr" | "newcomer" | "workPermit" | "nonResident";

export interface ResidencyRule {
  label: string;
  minDownPct: number; // floor on down payment, % of price
  ratePremiumPts: number; // added to the base mortgage rate
  foreignBuyerTaxPct: number; // extra purchase tax, % of price (0 if none)
  note: string;
}

export function residencyRule(res: Residency, countryCode: string): ResidencyRule {
  // Canada-anchored; other countries fall back to the same shape with softer numbers.
  const CA = countryCode === "CA";
  switch (res) {
    case "citizen":
      return { label: "Citizen", minDownPct: 5, ratePremiumPts: 0, foreignBuyerTaxPct: 0, note: "Best rates, insured mortgages from 5% down. The baseline everyone else is measured against." };
    case "pr":
      return { label: "Permanent resident", minDownPct: 5, ratePremiumPts: 0, foreignBuyerTaxPct: 0, note: "Treated like a citizen by most lenders once you have local credit history and income." };
    case "newcomer":
      return {
        label: "Newcomer (new PR / open permit)",
        minDownPct: CA ? 10 : 10,
        ratePremiumPts: 0.5,
        foreignBuyerTaxPct: 0,
        note: CA
          ? "Newcomer programs exist (e.g. from ~10% down) but a thin credit file usually means a rate premium and more documents. Improves fast as you build history."
          : "A short local credit history usually means a higher rate and a larger down payment until you've established yourself.",
      };
    case "workPermit":
      return {
        label: "Closed work permit",
        minDownPct: CA ? 10 : 15,
        ratePremiumPts: 1.0,
        foreignBuyerTaxPct: 0,
        note: CA
          ? "A closed work permit ties you to one employer, so lenders read your income as less secure and your credit file as thin — exactly why a newcomer car loan can land around 8% when an established citizen pays far less. Expect a rate premium and a larger down payment; it eases as you build Canadian credit and move toward PR."
          : "Tied to one employer and a short credit history — lenders price in the risk with a higher rate and a larger down payment until your status and file strengthen.",
      };
    case "nonResident":
      return {
        label: "Non-resident / foreign buyer",
        minDownPct: CA ? 35 : 30,
        ratePremiumPts: 1.0,
        foreignBuyerTaxPct: CA ? 20 : 0,
        note: CA
          ? "Steepest terms: typically 35%+ down, fewer lenders, a rate premium, and — where it applies — a foreign-buyer tax (~20% in BC/Ontario) on top. Canada's foreign-buyer ban also restricts many purchases outright."
          : "Typically the largest down payment, the fewest lenders and the highest rate; some countries add a foreign-buyer tax or restrict purchases.",
      };
  }
}

export interface HouseAnalysisInput {
  mode: Mode;

  // --- The property, off the listing ---
  listPrice: number; // asking price (buy) — local currency
  monthlyRent: number; // asking rent (rent) — local currency
  estValue: number; // the portal's estimated/assessed value (for tax + insurance basis).
  // Falls back to listPrice when 0.

  // --- Buying: the loan ---
  downPayment: number;
  annualRatePct: number; // mortgage rate
  termYears: number; // amortization length

  // --- Ongoing costs (annual % of value unless noted) ---
  propertyTaxPct: number; // ad valorem — tracks value
  insurancePct: number; // base, before the crime/climate multiplier
  maintenancePct: number; // the "1% rule"
  monthlyHoa: number; // strata / condo fee
  monthlyUtilities: number; // the extra utilities of a bigger owned home

  // --- Region / risk context (you set from the listing + local knowledge) ---
  crimeLevel: CrimeLevel; // drives insurance; the SHOULD-BE argument for tax relief
  climateRiskPct: number; // extra insurance load for flood/fire/quake exposure, % on premium
  // Region price history: the portal's own trailing numbers, if you have them.
  priceHistory?: PricePoint[]; // oldest → newest; e.g. assessment or sold comps
  regionAppreciationPct: number; // how fast local prices have grown (from the history or portal)

  // --- Location: commute (the hidden cost of WHERE the house is) ---
  commuteKmOneWay: number; // one-way distance to work; 0 = skip the factor
  commuteDaysPerWeek: number; // days commuted per week
  commuteCostPerKm: number; // fuel + wear, or transit-per-km, local currency
  commuteMinsOneWay: number; // one-way minutes — drives the TIME cost readout
  hourlyValue: number; // what an hour of your time is worth (salary-derived or set)

  // --- Who you are to the lender (changes the loan itself) ---
  residency: Residency; // citizen / PR / newcomer / closed work permit / non-resident
  countryCode: string; // anchors the residency rules (Canada-specific where it matters)

  // --- Money + forward look ---
  inflationPct: number; // CPI — erodes the mortgage but inflates every cost
  horizonYears: number; // how long you'd hold / stay
  // Renting comparison inputs (mode === "rent")
  annualRentGrowthPct: number;
}

export interface PricePoint {
  year: number;
  value: number;
}

/** One line of the drill-down: what it is, why, and (where defensible) what it should be. */
export interface Factor {
  key: string;
  label: string;
  annual: number; // what you pay per year now (0 for non-cost factors)
  monthly: number;
  why: string;
  // The honest contrast. Present only where there's a defensible "should".
  shouldBe?: {
    annual: number;
    note: string; // the argument for the should-be number
    deltaFavoursYou: boolean; // true if should-be is LOWER than is (you're overpaying)
  };
  rising: boolean; // does this structurally climb over time?
  rank: number; // display order
  // Optional non-money cost made visible (e.g. commute HOURS/yr) — the thing the
  // spreadsheet never charges you but your life pays.
  timeNote?: string;
}

export interface BankCut {
  // How the bank makes money on YOU: amortization front-loads interest.
  loan: number;
  monthlyPI: number;
  totalPaid: number; // principal + interest over the whole term
  totalInterest: number; // the bank's cut
  interestSharePct: number; // totalInterest / totalPaid
  firstYearInterest: number; // interest in year 1 (almost all of the payment early)
  firstYearPrincipal: number;
  // The schedule, sampled per year, for the interest-vs-principal chart.
  schedule: { year: number; interest: number; principal: number; balance: number }[];
}

export interface RateShock {
  // The floating-rate trap: a variable mortgage re-prices when the central bank
  // moves. We show what the SAME loan costs you monthly at today's rate and after
  // realistic jumps — the payment you didn't sign up for but could be handed.
  baseRatePct: number;
  baseMonthly: number;
  steps: { ratePct: number; monthly: number; deltaMonthly: number; deltaPct: number }[];
  worstMonthly: number; // the top step
  worstExtraPerYear: number; // extra cash/yr at the top step
  verdict: string;
}

export interface TaxMismatch {
  valueOnlyTax: number; // IS — ad valorem on value, ignoring risk
  riskAdjustedTax: number; // SHOULD-BE — what a risk-fair system would charge here
  extraInsuranceFromRisk: number; // what crime+climate ADDS to your insurance a year
  youPayForRiskTwice: boolean; // risk raises insurance AND tax never credits it back
  verdict: string;
}

export interface HouseAnalysisResult {
  mode: Mode;
  basisValue: number; // the value used for tax/insurance/maintenance
  factors: Factor[];
  // Monthly all-in (buy = PI + costs; rent = rent + renter's insurance)
  monthlyAllIn: number;
  annualAllIn: number;
  // Buy-only
  bank?: BankCut;
  taxMismatch?: TaxMismatch;
  rateShock?: RateShock;
  residencyEffect?: {
    rule: ResidencyRule;
    effectiveRatePct: number; // base rate + residency premium
    requiredDown: number; // the down-payment floor in cash
    requiredDownShort: number; // how much MORE you need than you put in (0 if covered)
    foreignBuyerTax: number; // one-time purchase tax from status (cash)
    citizenMonthly: number; // same loan, citizen rate — for the premium comparison
    yourMonthly: number; // same loan, your rate
    premiumPerYear: number; // what your status costs you a year on the mortgage alone
  };
  // Forward projection (year 1 vs year N), inflation-aware.
  projection: { year: number; nominal: number; real: number }[];
  // A plain verdict line.
  headline: string;
}

// --- Mortgage amortization, sampled per year ----------------------------------

function monthlyPayment(loan: number, annualRatePct: number, years: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

function buildBankCut(loan: number, annualRatePct: number, years: number): BankCut {
  const r = annualRatePct / 100 / 12;
  const pi = monthlyPayment(loan, annualRatePct, years);
  let balance = loan;
  let totalInterest = 0;
  let firstYearInterest = 0;
  let firstYearPrincipal = 0;
  const schedule: BankCut["schedule"] = [];
  for (let m = 1; m <= years * 12; m++) {
    const interest = balance * r;
    const principal = Math.min(balance, pi - interest);
    balance = Math.max(0, balance - principal);
    totalInterest += interest;
    if (m <= 12) {
      firstYearInterest += interest;
      firstYearPrincipal += principal;
    }
    if (m % 12 === 0) {
      // snapshot the year: its interest + principal
      schedule.push({
        year: m / 12,
        interest: 0,
        principal: 0,
        balance,
      });
    }
  }
  // Fill per-year interest/principal in a second pass (cheap + clear).
  balance = loan;
  let yi = 0;
  let yp = 0;
  let si = 0;
  for (let m = 1; m <= years * 12; m++) {
    const interest = balance * r;
    const principal = Math.min(balance, pi - interest);
    balance = Math.max(0, balance - principal);
    yi += interest;
    yp += principal;
    if (m % 12 === 0) {
      schedule[si].interest = yi;
      schedule[si].principal = yp;
      yi = 0;
      yp = 0;
      si++;
    }
  }
  const totalPaid = pi * years * 12;
  return {
    loan,
    monthlyPI: pi,
    totalPaid,
    totalInterest,
    interestSharePct: totalPaid > 0 ? (totalInterest / totalPaid) * 100 : 0,
    firstYearInterest,
    firstYearPrincipal,
    schedule,
  };
}

// --- The analysis -------------------------------------------------------------

export function computeHouseAnalysis(input: HouseAnalysisInput): HouseAnalysisResult {
  const basisValue = Math.max(0, input.estValue || input.listPrice);
  const crimeWord = CRIME_LABELS[input.crimeLevel].toLowerCase();

  // Insurance: base × crime multiplier, plus a climate load on top.
  const baseInsurance = (basisValue * input.insurancePct) / 100;
  const crimeMult = crimeInsuranceMultiplier(input.crimeLevel);
  const climateLoad = 1 + Math.max(0, input.climateRiskPct) / 100;
  const insurance = baseInsurance * crimeMult * climateLoad;
  const extraInsuranceFromRisk = insurance - baseInsurance; // what risk adds

  // Property tax: ad valorem — purely value-driven.
  const valueOnlyTax = (basisValue * input.propertyTaxPct) / 100;

  // Maintenance: the 1% rule, value-linked.
  const maintenance = (basisValue * input.maintenancePct) / 100;

  const hoa = Math.max(0, input.monthlyHoa) * 12;
  const utilities = Math.max(0, input.monthlyUtilities) * 12;

  const factors: Factor[] = [];
  let rank = 0;

  let bank: BankCut | undefined;
  let taxMismatch: TaxMismatch | undefined;
  let rateShock: RateShock | undefined;

  let residencyEffect: HouseAnalysisResult["residencyEffect"];

  if (input.mode === "buy") {
    // Who you are to the lender comes FIRST — it sets the rate and the down floor.
    const rule = residencyRule(input.residency, input.countryCode);
    const effectiveRatePct = input.annualRatePct + rule.ratePremiumPts;
    const requiredDown = (input.listPrice * rule.minDownPct) / 100;
    const downUsed = Math.max(Math.min(input.listPrice, input.downPayment), requiredDown);
    const requiredDownShort = Math.max(0, requiredDown - Math.max(0, input.downPayment));
    const foreignBuyerTax = (input.listPrice * rule.foreignBuyerTaxPct) / 100;

    const loan = Math.max(0, input.listPrice - downUsed);
    bank = buildBankCut(loan, effectiveRatePct, input.termYears);

    // What your status costs vs a citizen on the SAME loan.
    const citizenMonthly = monthlyPayment(loan, input.annualRatePct, input.termYears);
    const yourMonthly = bank.monthlyPI;
    residencyEffect = {
      rule,
      effectiveRatePct,
      requiredDown,
      requiredDownShort,
      foreignBuyerTax,
      citizenMonthly,
      yourMonthly,
      premiumPerYear: (yourMonthly - citizenMonthly) * 12,
    };

    // The floating-rate trap. A variable mortgage re-prices with the central bank;
    // the market swings and nobody steers it for you. Show the payment you could be
    // handed at +1 / +2 / +4 points on the SAME loan and remaining term.
    const base = effectiveRatePct; // your actual rate, status premium included
    const baseMonthly = monthlyPayment(loan, base, input.termYears);
    const steps = [1, 2, 4].map((d) => {
      const m = monthlyPayment(loan, base + d, input.termYears);
      return {
        ratePct: base + d,
        monthly: m,
        deltaMonthly: m - baseMonthly,
        deltaPct: baseMonthly > 0 ? ((m - baseMonthly) / baseMonthly) * 100 : 0,
      };
    });
    const worst = steps[steps.length - 1];
    rateShock = {
      baseRatePct: base,
      baseMonthly,
      steps,
      worstMonthly: worst.monthly,
      worstExtraPerYear: worst.deltaMonthly * 12,
      verdict: `On a FIXED rate, this payment can't move — you've locked the bank out of re-pricing you. On a FLOATING (variable) rate, a ${worst.ratePct.toFixed(
        1
      )}% market would hand you ${fmtShort(worst.monthly)}/mo — ${fmtShort(
        worst.deltaMonthly
      )} more every month, ${fmtShort(
        worst.deltaMonthly * 12
      )}/yr you never agreed to. The market isn't controlled for your benefit; a fixed rate is you refusing to play that game.`,
    };

    // Factor: the mortgage, drilled into the bank's cut.
    factors.push({
      key: "mortgage",
      label: "Mortgage (principal + interest)",
      annual: bank.monthlyPI * 12,
      monthly: bank.monthlyPI,
      why: `The bank lends ${fmtShort(loan)} and, over ${input.termYears} years, you pay back ${fmtShort(
        bank.totalPaid
      )} — of which ${fmtShort(bank.totalInterest)} (${bank.interestSharePct.toFixed(
        0
      )}%) is interest, the bank's cut. Amortization front-loads it: in year 1, ${fmtShort(
        bank.firstYearInterest
      )} of your payments is interest and only ${fmtShort(bank.firstYearPrincipal)} buys equity.`,
      rising: false, // a fixed-rate P&I is flat; inflation quietly shrinks its real weight
      rank: rank++,
    });

    // Tax mismatch — the heart of Ankur's question.
    // SHOULD-BE: a risk-fair system would credit the area's measured danger. We model
    // the should-be as the value-only tax REDUCED by the share of the premium that
    // risk added — i.e. if you already pay for the danger through insurance, the tax
    // shouldn't also ride up on the same house as if nothing were wrong.
    const riskRelief = Math.min(valueOnlyTax * 0.4, extraInsuranceFromRisk * 0.5);
    const riskAdjustedTax = Math.max(0, valueOnlyTax - riskRelief);
    const paysTwice = input.crimeLevel >= 2 || input.climateRiskPct > 0;
    taxMismatch = {
      valueOnlyTax,
      riskAdjustedTax,
      extraInsuranceFromRisk,
      youPayForRiskTwice: paysTwice,
      verdict: paysTwice
        ? `Crime here is ${crimeWord} and that risk already costs you ${fmtShort(
            extraInsuranceFromRisk
          )}/yr in extra insurance. Your property tax doesn't notice: it's charged on the home's value, not on how safe the street is. So you pay for the danger twice — once to the insurer for covering it, and again to the municipality which never credits it. A risk-fair tax would be nearer ${fmtShort(
            riskAdjustedTax
          )}.`
        : `Low risk here, so the value-based tax and your lived risk roughly line up — the mismatch bites hardest where an area is rough but still highly valued.`,
    };

    factors.push({
      key: "tax",
      label: "Property tax",
      annual: valueOnlyTax,
      monthly: valueOnlyTax / 12,
      why: `Charged as ${input.propertyTaxPct}% of the home's assessed value (${fmtShort(
        basisValue
      )}). It tracks what the house is worth, not whether the area got safer or rougher — and it rarely falls.`,
      shouldBe: paysTwice
        ? {
            annual: riskAdjustedTax,
            note: `You already pay ${fmtShort(
              extraInsuranceFromRisk
            )}/yr extra insurance for this area's risk. A risk-fair tax would credit some of that back, landing near ${fmtShort(
              riskAdjustedTax
            )} — not keep climbing on value alone.`,
            deltaFavoursYou: true,
          }
        : undefined,
      rising: true,
      rank: rank++,
    });

    factors.push({
      key: "insurance",
      label: "Home insurance",
      annual: insurance,
      monthly: insurance / 12,
      why: `Priced on risk: base ${fmtShort(baseInsurance)}, ×${crimeMult.toFixed(
        2
      )} for ${crimeWord} crime${
        input.climateRiskPct > 0 ? `, +${input.climateRiskPct}% climate/disaster load` : ""
      }. Rebuild costs and claims push it up year after year; it almost never comes back down.`,
      rising: true,
      rank: rank++,
    });

    factors.push({
      key: "maintenance",
      label: "Maintenance & repairs",
      annual: maintenance,
      monthly: maintenance / 12,
      why: `The '1% rule' — about ${input.maintenancePct}% of value a year on upkeep and aging systems. Worth more house, more to keep up.`,
      rising: true,
      rank: rank++,
    });

    if (hoa > 0)
      factors.push({
        key: "hoa",
        label: "HOA / strata fees",
        annual: hoa,
        monthly: hoa / 12,
        why: "Voted up by the board for reserves, repairs and the common property's own insurance. You don't control it.",
        rising: true,
        rank: rank++,
      });

    if (utilities > 0)
      factors.push({
        key: "utilities",
        label: "Extra utilities",
        annual: utilities,
        monthly: utilities / 12,
        why: "An owned home is usually bigger than a rental — more to heat, cool, power and water. Scales with the space, not your income.",
        rising: true,
        rank: rank++,
      });
  } else {
    // RENT: fewer factors — the landlord carries tax, insurance, maintenance, and
    // prices them INTO the rent. You pay them invisibly, plus the landlord's margin.
    const rentAnnual = Math.max(0, input.monthlyRent) * 12;
    const rentersInsurance = Math.max(120, basisValue * 0.0005); // contents cover, small
    factors.push({
      key: "rent",
      label: "Rent",
      annual: rentAnnual,
      monthly: input.monthlyRent,
      why: `The landlord's tax, insurance, maintenance and mortgage are all baked into this one number — plus their margin. You pay the same risk costs an owner does, just hidden inside the rent, with no equity to show for it. It rises ~${input.annualRentGrowthPct}%/yr.`,
      rising: true,
      rank: rank++,
    });
    factors.push({
      key: "renters-insurance",
      label: "Renter's insurance",
      annual: rentersInsurance,
      monthly: rentersInsurance / 12,
      why: "Covers your contents, not the building. Far cheaper than an owner's policy — the structural risk is the landlord's to insure (and to price into your rent).",
      rising: true,
      rank: rank++,
    });
  }

  // Commute — the hidden cost of WHERE the house is. Applies to rent OR buy: it's
  // about the location, not the tenure. We charge the cash (fuel/transit) AND make
  // the TIME visible, because a cheaper house an hour out isn't actually cheaper.
  if (input.commuteKmOneWay > 0 && input.commuteDaysPerWeek > 0) {
    const weeks = 48; // working weeks/yr, allowing for leave
    const tripsPerYear = input.commuteDaysPerWeek * weeks * 2; // round trips → ×2 legs
    const kmPerYear = tripsPerYear * input.commuteKmOneWay;
    const commuteCash = kmPerYear * Math.max(0, input.commuteCostPerKm);
    const hoursPerYear = (tripsPerYear * input.commuteMinsOneWay) / 60;
    const timeValue = hoursPerYear * Math.max(0, input.hourlyValue);
    factors.push({
      key: "commute",
      label: "Commute",
      annual: commuteCash,
      monthly: commuteCash / 12,
      why: `${input.commuteKmOneWay} km each way, ${input.commuteDaysPerWeek} days/wk — about ${Math.round(
        kmPerYear
      ).toLocaleString()} km/yr in fuel, wear or transit. A cheaper home farther out quietly spends this difference back.`,
      rising: true,
      rank: rank++,
      timeNote: `${Math.round(hoursPerYear)} hours a year in transit — worth about ${fmtShort(
        timeValue
      )} of your time. That's the cost the listing never shows.`,
    });
  }

  const annualAllIn = factors.reduce((s, f) => s + f.annual, 0);
  const monthlyAllIn = annualAllIn / 12;

  // Forward projection, inflation-aware. Rising lines grow with appreciation +
  // (insurance) its own inflation; the mortgage is flat nominal. "real" deflates by CPI.
  const projection: HouseAnalysisResult["projection"] = [];
  const appr = 1 + input.regionAppreciationPct / 100;
  const infl = 1 + input.inflationPct / 100;
  for (let y = 1; y <= Math.max(1, input.horizonYears); y++) {
    let nominal = 0;
    for (const f of factors) {
      if (!f.rising) nominal += f.annual;
      else if (f.key === "insurance") nominal += f.annual * Math.pow(appr * 1.01, y - 1);
      else if (f.key === "rent" || f.key === "renters-insurance")
        nominal += f.annual * Math.pow(1 + input.annualRentGrowthPct / 100, y - 1);
      else nominal += f.annual * Math.pow(appr, y - 1);
    }
    projection.push({ year: y, nominal, real: nominal / Math.pow(infl, y - 1) });
  }

  const headline =
    input.mode === "buy"
      ? `All-in, this home runs about ${fmtShort(monthlyAllIn)}/mo now — and ${
          bank ? `${fmtShort(bank.totalInterest)} of your mortgage goes to the bank as interest over ${input.termYears} years.` : ""
        }`
      : `All-in, renting this runs about ${fmtShort(
          monthlyAllIn
        )}/mo now — the owner's risk costs are inside it, you just can't see them.`;

  return {
    mode: input.mode,
    basisValue,
    factors,
    monthlyAllIn,
    annualAllIn,
    bank,
    taxMismatch,
    rateShock,
    residencyEffect,
    projection,
    headline,
  };
}

// Tiny local formatter so the engine's generated `why` strings read cleanly.
// The UI uses the app's own currency formatter for display numbers.
function fmtShort(n: number): string {
  const a = Math.abs(n);
  if (a >= 1e6) return `${(n / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e3) return `${Math.round(n / 1e3)}k`;
  return `${Math.round(n)}`;
}
