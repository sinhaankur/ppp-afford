// The real cost of owning a home — beyond the mortgage.
//
// Pure functions, no React, no I/O. This is the honest part of the app: the costs
// you don't negotiate and can't opt out of, and WHY they keep climbing.
//
// The uncomfortable truths it encodes:
//   • Insurance rises with CRIME, climate/disaster risk, and rebuild-cost inflation —
//     and once it rises it rarely comes back down.
//   • Property TAX tracks the home's ASSESSED VALUE, not how safe or nice the area is.
//     So an area can get less safe (insurance up) while taxes still rise with value.
//     That mismatch is the point: taxes are not "right" relative to lived risk.
//   • Maintenance is the "1% rule" — roughly 1% of value a year, forever, rising with value.
//   • HOA/strata + the extra utilities of a bigger home are the quiet, permanent add-ons.
//
// Refs (indicative, cited in the UI):
//   III on why premiums rise (claims frequency, rebuild costs, catastrophe exposure):
//     https://www.iii.org/
//   CFPB on the full cost of homeownership beyond principal & interest:
//     https://www.consumerfinance.gov/
//   "1% rule" for maintenance is an industry rule of thumb, not a guarantee.

export type CrimeLevel = 0 | 1 | 2 | 3 | 4; // very low → very high

export const CRIME_LABELS = ["Very low", "Low", "Moderate", "High", "Very high"] as const;

export interface CostPressuresInput {
  homeValue: number; // current assessed/market value
  crimeLevel: CrimeLevel;
  // Base annual rates as % of home value (indicative, editable):
  baseInsurancePct: number; // e.g. 0.35 at low crime
  propertyTaxPct: number; // e.g. 1.0 — tracks value, NOT safety
  maintenancePct: number; // e.g. 1.0 — the "1% rule"
  monthlyHoa: number; // strata / condo fee, local currency
  monthlyUtilities: number; // the extra utilities of owning vs renting
  // Forward look:
  years: number; // how far to project the "keeps rising" curve
  annualAppreciationPct: number; // home value growth (drives tax + insurance + maint up)
  insuranceInflationPct: number; // premium inflation ON TOP of value (rebuild costs, claims)
}

export interface CostLine {
  key: string;
  label: string;
  annual: number;
  why: string;
  rising: boolean; // does this line structurally climb over time?
}

export interface CostPressuresResult {
  lines: CostLine[];
  totalAnnual: number;
  totalMonthly: number;
  // The honest mismatch, stated plainly:
  taxMismatchNote: string;
  // "keeps rising" projection: total non-mortgage cost at year 1 vs year N.
  projectedTotalYear1: number;
  projectedTotalYearN: number;
  insuranceYear1: number;
  insuranceYearN: number;
}

/**
 * Crime multiplier on the insurance premium. Higher crime → more theft/vandalism
 * claims → higher premium. These multipliers are indicative, not an actuarial quote.
 */
export function crimeInsuranceMultiplier(level: CrimeLevel): number {
  return [0.85, 1.0, 1.25, 1.6, 2.1][level];
}

export function computeCostPressures(input: CostPressuresInput): CostPressuresResult {
  const v = Math.max(0, input.homeValue);

  const insurance =
    (v * input.baseInsurancePct) / 100 * crimeInsuranceMultiplier(input.crimeLevel);
  const tax = (v * input.propertyTaxPct) / 100;
  const maintenance = (v * input.maintenancePct) / 100;
  const hoa = Math.max(0, input.monthlyHoa) * 12;
  const utilities = Math.max(0, input.monthlyUtilities) * 12;

  const crimeWord = CRIME_LABELS[input.crimeLevel].toLowerCase();

  const lines: CostLine[] = [
    {
      key: "tax",
      label: "Property tax",
      annual: tax,
      why: "Set as a share of the home's assessed value — it tracks what the house is worth, not whether the area got safer or rougher. It rarely falls.",
      rising: true,
    },
    {
      key: "insurance",
      label: "Home insurance",
      annual: insurance,
      why: `Priced on risk. Crime here is ${crimeWord}, which lifts theft and vandalism claims. Add climate/disaster exposure and rising rebuild costs — premiums climb and almost never come back down.`,
      rising: true,
    },
    {
      key: "maintenance",
      label: "Maintenance & repairs",
      annual: maintenance,
      why: "The '1% rule' — roughly 1% of the home's value a year on upkeep, aging systems and rework. As the house is worth more, the upkeep costs more too.",
      rising: true,
    },
    {
      key: "hoa",
      label: "HOA / strata fees",
      annual: hoa,
      why: "Shared-building or community fees. You don't control them — the board votes them up for reserves, repairs and insurance of the common property.",
      rising: hoa > 0,
    },
    {
      key: "utilities",
      label: "Extra utilities",
      annual: utilities,
      why: "A home you own is usually bigger than a rental — more to heat, cool, power and water. These scale with the space, not your income.",
      rising: utilities > 0,
    },
  ];

  const totalAnnual = lines.reduce((s, l) => s + l.annual, 0);

  // "Keeps rising" projection. Value-linked lines grow with appreciation; insurance
  // grows with appreciation AND its own premium inflation (the part you can't stop).
  const years = Math.max(1, input.years);
  const appr = Math.pow(1 + input.annualAppreciationPct / 100, years - 1);
  const insInfl = Math.pow(1 + input.insuranceInflationPct / 100, years - 1);

  const insuranceYear1 = insurance;
  const insuranceYearN = insurance * appr * insInfl;

  const valueLinkedYear1 = tax + maintenance;
  const valueLinkedYearN = (tax + maintenance) * appr;
  const flatLines = hoa + utilities; // treated as roughly flat for the headline

  const projectedTotalYear1 = insuranceYear1 + valueLinkedYear1 + flatLines;
  const projectedTotalYearN = insuranceYearN + valueLinkedYearN + flatLines;

  const taxMismatchNote =
    "Notice the mismatch: insurance reacts to how risky your area actually is, but the tax bill is pinned to the home's value. An area can get less safe — insurance up — while the tax still rises with price. The tax isn't 'right' about your lived risk; it was never measuring it.";

  return {
    lines,
    totalAnnual,
    totalMonthly: totalAnnual / 12,
    taxMismatchNote,
    projectedTotalYear1,
    projectedTotalYearN,
    insuranceYear1,
    insuranceYearN,
  };
}
