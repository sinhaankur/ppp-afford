"use client";

import { motion } from "framer-motion";
import { Country, churnDefaults } from "@/lib/countries";
import { computeChurn } from "@/lib/churn";
import { AffordResult } from "@/lib/affordability";
import { CANADA_CONTEXT } from "@/lib/churn";
import { formatMoney } from "@/lib/format";

const ease = [0.16, 1, 0.3, 1] as const;

export function MachinePanel({
  result,
  country,
  holdingYears = 7,
  appreciationPct = 3,
}: {
  result: AffordResult;
  country: Country;
  holdingYears?: number;
  appreciationPct?: number;
}) {
  const d = churnDefaults(country);
  const churn = computeChurn({
    homePrice: result.maxHomePrice,
    loanAmount: result.maxLoan,
    annualRatePct: country.avgMortgageRate,
    termYears: result.mortgageTermYears,
    holdingYears,
    annualAppreciationPct: appreciationPct,
    commissionPct: d.commissionPct,
    transferTaxPct: d.transferTaxPct,
  });

  // Flow bar: who got paid over the holding period.
  const toYou = Math.max(0, churn.equityToYou);
  const toBank = churn.interestPaid;
  const toAgents = churn.commissionPaid;
  const toGov = churn.transferTaxPaid;
  const total = toYou + toBank + toAgents + toGov || 1;

  const segments = [
    { label: "You (equity)", value: toYou, color: "#3ECF8E" },
    { label: "Bank (interest)", value: toBank, color: "#f59e0b" },
    { label: "Agents (commission)", value: toAgents, color: "#60a5fa" },
    { label: "Government (transfer tax)", value: toGov, color: "#a78bfa" },
  ];

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
      className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-6"
    >
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
        See the machine
      </div>
      <h2 className="mt-2 text-xl font-semibold text-paper">
        Where your money actually goes
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-paper/70">
        If you bought this {formatMoney(result.maxHomePrice, country.currency)} home and sold after{" "}
        {holdingYears} years, here&apos;s who got paid.
      </p>

      {/* Flow bar */}
      <div className="mt-5 flex h-4 w-full overflow-hidden rounded-full bg-white/5">
        {segments.map((s) => (
          <div
            key={s.label}
            style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }}
            className="h-full transition-all duration-700"
            title={`${s.label}: ${formatMoney(s.value, country.currency)}`}
          />
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {segments.map((s) => (
          <div key={s.label} className="text-sm">
            <span className="inline-block h-2 w-2 rounded-full align-middle" style={{ backgroundColor: s.color }} />
            <span className="ml-2 text-muted">{s.label}</span>
            <div className="mt-0.5 font-semibold tabular-nums text-paper">
              {formatMoney(s.value, country.currency)}
            </div>
          </div>
        ))}
      </div>

      {/* Churn: same house, sold again and again */}
      <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.03] p-5">
        <div className="text-sm font-medium text-paper">
          The same house, sold {churn.tradesPerLifetime}× in its life
        </div>
        <p className="mt-2 text-sm leading-relaxed text-paper/75">
          A home lasts ~75 years. Held {holdingYears} years at a time, it changes hands about{" "}
          <span className="text-accent font-semibold">{churn.tradesPerLifetime} times</span>. The four
          walls produce nothing new — but each sale re-charges commission and transfer tax on an
          ever-higher price. Over its lifetime the churn alone extracts{" "}
          <span className="text-accent font-semibold">
            {formatMoney(churn.lifetimeChurnCost, country.currency)}
          </span>{" "}
          in fees and taxes. Only the family living there changes; the institutions collecting stay the same.
        </p>
      </div>

      {/* Lending context: the bank, fixed vs variable, the economy */}
      <div className="mt-6 space-y-4">
        <ContextRow title={`Who "the bank" is in ${country.name}`}>{d.lenderNote}</ContextRow>
        <ContextRow title={`The rate: ${country.avgMortgageRate}% mortgage vs ${d.policyRate}% policy rate`}>
          Your {country.avgMortgageRate}% mortgage sits on top of the central bank&apos;s{" "}
          {d.policyRate}% policy rate — the gap is the bank&apos;s spread (its margin plus risk).{" "}
          {CANADA_CONTEXT.fixedVariableNote}
        </ContextRow>
        <ContextRow title="Why the country's economy decides everything">
          {CANADA_CONTEXT.economyNote}
        </ContextRow>
      </div>

      <p className="mt-5 text-[11px] leading-relaxed text-muted">
        Indicative figures: commission {d.commissionPct}%, transfer tax {d.transferTaxPct}%, policy
        rate {d.policyRate}%, {appreciationPct}% annual price growth assumed. Educational model, not
        advice. Sources: Zolo (commission), Ratehub (land transfer tax), WOWA/OSFI (bank share).
      </p>
    </motion.section>
  );
}

function ContextRow({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-accent/40 pl-4">
      <div className="text-sm font-medium text-paper">{title}</div>
      <p className="mt-1 text-sm leading-relaxed text-paper/70">{children}</p>
    </div>
  );
}
