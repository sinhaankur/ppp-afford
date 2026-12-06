// Money flow — where every dollar of owning a home actually goes, and to whom.
//
// This is the relational layer: the app's separate engines all describe the same
// system from different angles. This one stitches them into a single picture — YOU at
// the centre, and the entities you pay, each with a real amount and a link to the
// section that explains it. Nothing here is new economics; it's the existing numbers,
// related.
//
// Pure functions. No React, no I/O.

export interface FlowEntity {
  key: string;
  label: string; // the entity: Bank, Municipality, Insurer, Land / seller, You
  role: string; // one line: what they take / why
  monthly: number; // what goes to them per month (indicative, year 1)
  lifetime?: number; // total over the mortgage, where it's the honest figure (bank)
  tone: "bank" | "tax" | "insurer" | "land" | "you";
  section: string; // the page section id to jump to
  note: string; // the relationship in a sentence
}

export interface MoneyFlowInput {
  homePrice: number;
  downPayment: number;
  annualRatePct: number; // effective (status premium already folded in)
  termYears: number;
  propertyTaxPct: number;
  insurancePct: number;
  crimeMultiplier: number; // from cost-pressures (crime lifts insurance)
}

export interface MoneyFlowResult {
  entities: FlowEntity[];
  totalMonthly: number; // everything that leaves you per month (year 1)
  toOthersMonthly: number; // the share that is NOT your own equity
  equityMonthly: number; // the principal you keep (year-1 average)
  keepSharePct: number; // equity / total — how little of month one is yours
}

function monthlyPI(loan: number, annualRatePct: number, years: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

export function computeMoneyFlow(input: MoneyFlowInput): MoneyFlowResult {
  const loan = Math.max(0, input.homePrice - Math.max(0, input.downPayment));
  const r = input.annualRatePct / 100 / 12;
  const pi = monthlyPI(loan, input.annualRatePct, input.termYears);

  // Year-1 split of the P&I: almost all interest early on.
  const firstInterest = loan * r;
  const firstPrincipal = Math.max(0, pi - firstInterest);
  const totalInterest = pi * input.termYears * 12 - loan;

  const taxMonthly = (input.homePrice * input.propertyTaxPct) / 100 / 12;
  const insuranceMonthly =
    ((input.homePrice * input.insurancePct) / 100 / 12) * Math.max(0.1, input.crimeMultiplier);

  // The land/seller already got the price up front via your down payment + the loan
  // principal; per-month we attribute the principal portion as "buying the asset back
  // from the lender" — the equity you keep. The seller/land is a one-time transfer, so
  // we show it as the price, not a monthly, but keep a node for the relationship.
  const entities: FlowEntity[] = [
    {
      key: "bank",
      label: "The bank",
      role: "lends the money, takes the interest",
      monthly: firstInterest,
      lifetime: totalInterest,
      tone: "bank",
      section: "property",
      note: "You borrow the price; the bank charges interest for the wait. Early on, almost every payment is theirs — over the full term it's hundreds of thousands.",
    },
    {
      key: "municipality",
      label: "The municipality",
      role: "property tax, on value",
      monthly: taxMonthly,
      tone: "tax",
      section: "property",
      note: "Taxes you on the home's value — not on how safe the street is. It rarely falls, and your risk never credits it back.",
    },
    {
      key: "insurer",
      label: "The insurer",
      role: "premium, priced on risk",
      monthly: insuranceMonthly,
      tone: "insurer",
      section: "property",
      note: "Prices your premium on crime, climate and rebuild cost. The riskier the area, the more you pay — the one place your risk is actually counted.",
    },
    {
      key: "you",
      label: "You keep",
      role: "equity (the principal)",
      monthly: firstPrincipal,
      tone: "you",
      section: "machine",
      note: "The only part of the payment that becomes yours — tiny at first, growing as the loan ages. This is the equity the whole thing is supposedly for.",
    },
  ];

  const totalMonthly = entities.reduce((s, e) => s + e.monthly, 0);
  const equityMonthly = firstPrincipal;
  const toOthersMonthly = totalMonthly - equityMonthly;
  const keepSharePct = totalMonthly > 0 ? (equityMonthly / totalMonthly) * 100 : 0;

  return { entities, totalMonthly, toOthersMonthly, equityMonthly, keepSharePct };
}
