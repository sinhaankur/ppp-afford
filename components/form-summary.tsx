"use client";

// A ticket strip of the inputs behind the numbers on screen, so steps 2 and 3
// always say what they're based on — with a one-tap way back to edit them.

import { FormState, destCodeFor } from "@/components/calculator-form";
import { Country, findCountry } from "@/lib/countries";
import { formatMoney } from "@/lib/format";

export function FormSummary({ form, onEdit }: { form: FormState; onEdit: () => void }) {
  const home: Country | undefined = findCountry(form.homeCountryCode);
  const dest: Country | undefined = findCountry(destCodeFor(form));
  if (!home || !dest) return null;

  const staying = dest.code === home.code;

  const items: { label: string; value: string }[] = [
    { label: staying ? "Where" : "From", value: home.name },
    ...(staying ? [] : [{ label: "To", value: dest.name }]),
    { label: "Salary", value: `${formatMoney(form.annualSalary, home.currency)}/yr` },
    { label: "Saved", value: formatMoney(form.downPayment, home.currency) },
    { label: "Rate", value: `${form.annualRatePct}%` },
    { label: "Age", value: `${form.age}` },
  ];

  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-ink/10 bg-sheet/80 px-4 py-3">
      <dl className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
        {items.map((it) => (
          <div key={it.label} className="flex items-baseline gap-1.5">
            <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-ink/55">{it.label}</dt>
            <dd className="text-[13px] font-medium tabular-nums text-ink">{it.value}</dd>
          </div>
        ))}
      </dl>
      <button
        type="button"
        onClick={onEdit}
        className="ml-auto inline-flex items-center gap-1 rounded-full border border-ink/15 bg-paper px-3 py-1.5 text-[12px] font-medium text-ink transition-colors hover:border-accent/60 hover:text-accent"
      >
        Edit details
      </button>
    </div>
  );
}
