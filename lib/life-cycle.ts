// Life cycle — the buyer and the house, aging side by side.
//
// Two clocks run at once and nobody lines them up for you:
//   • YOU age. Your income rises, plateaus, then stops at retirement — but the
//     mortgage must be repaid by then. The older you start, the shorter the runway,
//     the bigger the monthly bite.
//   • The HOUSE ages. It's worth more over time, so tax and insurance climb with it;
//     and it wears out, so maintenance climbs too. The costs you can't negotiate go
//     UP for the whole time you own it.
//
// This engine produces a simple year-by-year story for ONE person buying ONE house,
// so the UI can draw the two timelines together and say, in plain words, where they
// cross and where they pinch.
//
// Pure functions. No React, no I/O. Indicative model, clearly labelled — not advice.

export interface LifeCycleInput {
  age: number; // the buyer's age at purchase
  retireAge: number; // when income stops (default 65)
  annualSalary: number; // gross now
  salaryGrowthPct: number; // real income growth while working (slows with age)
  homeValue: number; // purchase price
  downPayment: number;
  annualRatePct: number; // effective mortgage rate (status premium already in)
  termYears: number; // amortization length
  propertyTaxPct: number;
  insurancePct: number;
  maintenancePct: number;
  appreciationPct: number; // home value growth/yr
}

export interface LifeYear {
  age: number;
  year: number; // 0 = purchase year
  working: boolean; // still earning?
  monthlyIncome: number; // gross/mo this year
  homeValue: number; // the house's value this year
  mortgagePayment: number; // monthly P&I (0 once paid off)
  carryCosts: number; // monthly tax + insurance + maintenance (the un-negotiables)
  totalHousing: number; // mortgage + carry, monthly
  burdenPct: number; // totalHousing / monthlyIncome (or of last income after retiring)
  mortgagePaidOff: boolean;
  retired: boolean;
}

export interface LifeCycleResult {
  years: LifeYear[];
  payoffAge: number | null; // age the mortgage is gone (null if never within life window)
  retireAge: number;
  mortgageEndsAfterRetirement: boolean; // the danger: still paying after income stops
  peakBurdenPct: number; // worst housing-share-of-income year
  peakBurdenAge: number;
  // plain-language takeaways the UI can show verbatim
  story: string[];
}

function monthlyPI(loan: number, annualRatePct: number, years: number): number {
  const n = years * 12;
  const r = annualRatePct / 100 / 12;
  if (loan <= 0) return 0;
  if (r === 0) return loan / n;
  return (loan * r) / (1 - Math.pow(1 + r, -n));
}

export function computeLifeCycle(input: LifeCycleInput): LifeCycleResult {
  const loan = Math.max(0, input.homeValue - Math.max(0, input.downPayment));
  const pi = monthlyPI(loan, input.annualRatePct, input.termYears);
  const payoffAge = input.age + input.termYears;
  const retireAge = input.retireAge;

  const years: LifeYear[] = [];
  const endAge = Math.min(95, Math.max(payoffAge, retireAge) + 8); // a little past both
  let income = input.annualSalary;
  let value = input.homeValue;
  let peakBurdenPct = 0;
  let peakBurdenAge = input.age;
  let lastWorkingIncome = input.annualSalary;

  for (let a = input.age; a <= endAge; a++) {
    const y = a - input.age;
    const working = a < retireAge;
    if (working) {
      // income grows, but the growth rate decays with age (careers plateau)
      lastWorkingIncome = income;
    }
    // In retirement, model income as a pension-ish fraction of last salary.
    const effIncome = working ? income : lastWorkingIncome * 0.6;
    const monthlyIncome = effIncome / 12;

    const mortgagePaidOff = y >= input.termYears;
    const mortgagePayment = mortgagePaidOff ? 0 : pi;

    const carryAnnual =
      (value * input.propertyTaxPct) / 100 +
      (value * input.insurancePct) / 100 +
      (value * input.maintenancePct) / 100;
    const carryCosts = carryAnnual / 12;

    const totalHousing = mortgagePayment + carryCosts;
    const burdenPct = monthlyIncome > 0 ? (totalHousing / monthlyIncome) * 100 : 0;
    if (burdenPct > peakBurdenPct) {
      peakBurdenPct = burdenPct;
      peakBurdenAge = a;
    }

    years.push({
      age: a,
      year: y,
      working,
      monthlyIncome,
      homeValue: value,
      mortgagePayment,
      carryCosts,
      totalHousing,
      burdenPct,
      mortgagePaidOff,
      retired: !working,
    });

    // advance for next year
    if (working) {
      // growth decays: full rate early, tapering toward 0 near retirement
      const yearsLeft = Math.max(1, retireAge - a);
      const decay = Math.min(1, yearsLeft / 25);
      income = income * (1 + (input.salaryGrowthPct / 100) * decay);
    }
    value = value * (1 + input.appreciationPct / 100);
  }

  const mortgageEndsAfterRetirement = payoffAge > retireAge;

  const story: string[] = [];
  story.push(
    mortgageEndsAfterRetirement
      ? `You'd still owe the bank at ${retireAge}, when your pay stops. The loan runs to ${payoffAge} — ${payoffAge - retireAge} years of mortgage on a retirement income.`
      : `The mortgage is gone by ${payoffAge}, before you retire at ${retireAge}. After that, only the house's own costs remain.`
  );
  story.push(
    `While you own it, the house keeps getting more expensive to hold: tax, insurance and upkeep all rise with its value — they're highest exactly when you can least negotiate them.`
  );
  story.push(
    `Your housing costs hit their worst at age ${peakBurdenAge}, eating about ${Math.round(
      peakBurdenPct
    )}% of your income that year. The rule of thumb says keep it under 36%.`
  );

  return {
    years,
    payoffAge: payoffAge <= endAge ? payoffAge : null,
    retireAge,
    mortgageEndsAfterRetirement,
    peakBurdenPct,
    peakBurdenAge,
    story,
  };
}
