# Can I afford to live there?

A housing & rent **affordability calculator**, PPP-adjusted across countries.

Enter your **salary** and a **country** — it shows the **home you could buy** and the
**rent you could comfortably carry**, normalized for **purchasing power (PPP)** so the
numbers mean the same thing everywhere. Then it teaches you where the money actually goes.

## How it works

- **Buying power** uses the standard lender methodology — the Fannie Mae / CFPB
  **28/36 debt-to-income rule**: housing payment ≤ 28% of gross income, housing + all
  debts ≤ 36%. The maximum loan is solved by inverting the mortgage amortization formula,
  then the down payment is added to get the max home price.
- **Age → mortgage term.** A younger borrower gets a longer loan (capped at 30 years,
  must finish by ~70), which raises the affordable price. This is the honest reason age matters.
- **Comfortable rent** = 30% of gross monthly income; the "stretch" figure is 40%.
- **PPP conversion factors** are fetched **live** from the
  [World Bank](https://data.worldbank.org/indicator/PA.NUS.PPP) (indicator `PA.NUS.PPP`),
  keyless and free, cached daily, with a bundled fallback when a value is missing.
- **Typical home price-to-income ratios** are indicative figures (Numbeo, 2025), used for
  the score and world ranking — explicitly labelled as reference data, not a quote.

### The gamified + teaching layer

- A **0–100 Affordability Score** with a letter grade.
- A **world rank** — PPP-normalized, so "better off than N countries" is a real comparison.
- **Unlockable housing tiers** (A room → Studio → Flat → House → Family home → Villa).
- A **"How the game is rigged"** panel: total interest paid over the loan, the bank's
  spread, front-loaded interest, why the 28/36 rule protects the lender, and why cheaper
  borrowing tends to push prices up rather than down.

## Stack

Next.js 14 (App Router) · TypeScript · Tailwind · Framer Motion. Deploys to Vercel.

```bash
pnpm install
pnpm dev      # http://localhost:3000
pnpm build
```

## Caveats

Educational estimate, **not financial advice or a loan offer**. Real affordability depends
on your taxes, credit, local lending rules, and life — this is a clear-eyed starting point.
