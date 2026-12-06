// Household factors — who actually lives here, and what that does to the math.
//
// The sticker "affordability" number assumes one earner, no kids, no car. Real life
// isn't that. This engine adjusts the picture for:
//   • INCOME MODE — single vs dual earner. Two incomes lift the DTI ceiling, but
//     lenders (and reality) haircut the second income a little: it's exposure to one
//     more job that can vanish, and childcare often eats into it.
//   • DEPENDENTS — kids cost money every month before the mortgage is even paid, and
//     lenders count them against your back-end ratio.
//   • A CAR (often two) — outside a transit core, a family needs to drive. That's a
//     loan + fuel + insurance + upkeep, every month, that competes with the mortgage.
//     Ties to the newcomer reality: a thin credit file means a high car-loan rate.
//
// Pure functions. No React, no I/O. Indicative, clearly labelled — not advice.

export type IncomeMode = "single" | "dual";

export interface HouseholdInput {
  primaryAnnualSalary: number; // the main earner
  secondAnnualSalary: number; // the partner's gross (0 if single)
  incomeMode: IncomeMode;
  dependents: number; // children / people you support
  monthlyDebts: number; // existing debts BEFORE a car (the form's value)

  // Car — the cost of living where transit is thin.
  needsCar: boolean;
  cars: number; // how many
  carPaymentEach: number; // monthly loan/lease per car (0 if owned outright)
  carRunningEach: number; // fuel + insurance + upkeep, monthly, per car
}

export interface HouseholdResult {
  // Income the lender will actually count (second income haircut applied).
  effectiveAnnualIncome: number;
  secondIncomeCounted: number; // how much of the partner's pay counts
  secondIncomeHaircutPct: number;

  // Extra monthly obligations that eat the 36% back-end room.
  dependentMonthlyCost: number;
  carMonthlyCost: number; // payments + running across all cars
  extraMonthlyObligations: number; // dependents + car (what gets added to debts)

  // The combined "debts" figure to feed the affordability engine's back-end.
  adjustedMonthlyDebts: number;

  // Plain-language lines the UI shows verbatim.
  notes: string[];
}

// A lender typically counts ~100% of a stable primary income and discounts a second
// income modestly (variability, childcare drag). 10% is a reasonable indicative haircut.
const SECOND_INCOME_HAIRCUT = 0.1;
// Indicative monthly cost per dependent that competes with the mortgage (food, care,
// activities) — a planning figure, not a benefits calculation.
const DEPENDENT_MONTHLY = 450;

export function computeHousehold(input: HouseholdInput): HouseholdResult {
  const primary = Math.max(0, input.primaryAnnualSalary);
  const second = input.incomeMode === "dual" ? Math.max(0, input.secondAnnualSalary) : 0;

  const secondIncomeCounted = second * (1 - SECOND_INCOME_HAIRCUT);
  const effectiveAnnualIncome = primary + secondIncomeCounted;

  const dependentMonthlyCost = Math.max(0, input.dependents) * DEPENDENT_MONTHLY;

  const carCount = input.needsCar ? Math.max(1, input.cars) : 0;
  const carMonthlyCost =
    carCount * (Math.max(0, input.carPaymentEach) + Math.max(0, input.carRunningEach));

  const extraMonthlyObligations = dependentMonthlyCost + carMonthlyCost;
  const adjustedMonthlyDebts = Math.max(0, input.monthlyDebts) + extraMonthlyObligations;

  const notes: string[] = [];
  if (input.incomeMode === "dual" && second > 0) {
    notes.push(
      `Two incomes lift what you can borrow — but a lender usually counts the second at about ${Math.round(
        (1 - SECOND_INCOME_HAIRCUT) * 100
      )}%, not all of it. It's one more job that could go, and childcare often eats the rest.`
    );
  } else {
    notes.push(
      `On a single income, the whole mortgage rests on one job. There's no second earner to absorb a rate rise, a repair, or a layoff — the lender knows it, and so should you.`
    );
  }
  if (input.dependents > 0) {
    notes.push(
      `${input.dependents} dependent${input.dependents > 1 ? "s" : ""} cost roughly ${Math.round(
        dependentMonthlyCost
      )}/mo before the mortgage — and a lender counts that against your 36% ceiling, lowering what you can borrow.`
    );
  }
  if (carCount > 0) {
    notes.push(
      `${carCount === 1 ? "A car" : `${carCount} cars`} adds about ${Math.round(
        carMonthlyCost
      )}/mo (payments + fuel, insurance, upkeep). Outside a transit core a family can't skip it — it directly competes with the mortgage, and a thin credit file makes the loan dearer.`
    );
  }

  return {
    effectiveAnnualIncome,
    secondIncomeCounted,
    secondIncomeHaircutPct: SECOND_INCOME_HAIRCUT * 100,
    dependentMonthlyCost,
    carMonthlyCost,
    extraMonthlyObligations,
    adjustedMonthlyDebts,
    notes,
  };
}
