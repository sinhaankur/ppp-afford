"use client";

import { motion } from "framer-motion";
import { Country, churnDefaults } from "@/lib/countries";
import { computeChurn } from "@/lib/churn";
import { AffordResult } from "@/lib/affordability";
import { CANADA_CONTEXT } from "@/lib/churn";
import { formatMoney } from "@/lib/format";
import { useCountUp } from "@/lib/use-count-up";
import { UserIcon, BankIcon, TagIcon, CivicIcon, HomeIcon } from "./icons";
import { SVGProps } from "react";

type IconCmp = (p: SVGProps<SVGSVGElement> & { size?: number }) => JSX.Element;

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
  const cur = country.currency;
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

  const toYou = Math.max(0, churn.equityToYou);
  const toBank = churn.interestPaid;
  const toAgents = churn.commissionPaid;
  const toGov = churn.transferTaxPaid;
  const total = toYou + toBank + toAgents + toGov || 1;

  const segments: {
    key: string;
    label: string;
    note: string;
    value: number;
    color: string;
    Icon: IconCmp;
  }[] = [
    { key: "you", label: "You", note: "equity you keep", value: toYou, color: "#3ECF8E", Icon: UserIcon },
    { key: "bank", label: "The bank", note: "interest", value: toBank, color: "#f59e0b", Icon: BankIcon },
    { key: "agents", label: "Agents", note: "commission", value: toAgents, color: "#60a5fa", Icon: TagIcon },
    { key: "gov", label: "Government", note: "transfer tax", value: toGov, color: "#a78bfa", Icon: CivicIcon },
  ];

  // Of every $ that moved, how much stayed with YOU vs. the system?
  const yourShare = Math.round((toYou / total) * 100);

  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease }}
      className="mt-6 rounded-2xl border border-white/10 bg-white/[0.04] p-6 md:p-8"
    >
      <div className="font-mono text-xs uppercase tracking-[0.2em] text-accent">
        See the machine
      </div>
      <h2 className="mt-2 text-2xl font-semibold tracking-tight text-paper">
        Where your money actually goes
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-paper/70">
        If you bought this {formatMoney(result.maxHomePrice, cur)} home and sold after{" "}
        {holdingYears} years, here&apos;s who got paid — and how little of it stayed yours.
      </p>

      {/* Headline: your share of the money that moved */}
      <div className="mt-6 flex items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
        <ShareDial pct={yourShare} />
        <div>
          <div className="text-sm text-paper/80">
            Of every dollar that moved through this deal,
          </div>
          <div className="mt-0.5 text-lg text-paper">
            <span className="font-semibold text-accent">{yourShare}%</span> stayed with you —{" "}
            <span className="text-paper/70">{100 - yourShare}% went to the machine.</span>
          </div>
        </div>
      </div>

      {/* Animated flow bars */}
      <div className="mt-6 space-y-3">
        {segments.map(({ key, ...s }, i) => (
          <FlowBar key={key} {...s} total={total} currency={cur} delay={0.1 + i * 0.08} />
        ))}
      </div>

      {/* Churn: same house, sold again and again — visualized */}
      <ChurnVisual
        trades={churn.tradesPerLifetime}
        holdingYears={holdingYears}
        lifetimeChurnCost={churn.lifetimeChurnCost}
        homePrice={result.maxHomePrice}
        salePrice={churn.salePrice}
        currency={cur}
      />

      {/* Lending context */}
      <div className="mt-8 space-y-4">
        <ContextRow icon={<BankIcon size={16} />} title={`Who "the bank" is in ${country.name}`}>
          {d.lenderNote}
        </ContextRow>
        <ContextRow
          icon={<CivicIcon size={16} />}
          title={`The rate: ${country.avgMortgageRate}% mortgage vs ${d.policyRate}% policy rate`}
        >
          Your {country.avgMortgageRate}% mortgage sits on top of the central bank&apos;s{" "}
          {d.policyRate}% policy rate — the gap is the bank&apos;s spread (its margin plus risk).{" "}
          {CANADA_CONTEXT.fixedVariableNote}
        </ContextRow>
        <ContextRow icon={<HomeIcon size={16} />} title="Why the country's economy decides everything">
          {CANADA_CONTEXT.economyNote}
        </ContextRow>
      </div>

      <p className="mt-6 text-[11px] leading-relaxed text-muted">
        Indicative figures: commission {d.commissionPct}%, transfer tax {d.transferTaxPct}%, policy
        rate {d.policyRate}%, {appreciationPct}% annual price growth assumed. Educational model, not
        advice. Sources: Zolo (commission), Ratehub (land transfer tax), WOWA/OSFI (bank share).
      </p>
    </motion.section>
  );
}

// A small dial showing your share of the money.
function ShareDial({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  const dash = (pct / 100) * c;
  const counted = Math.round(useCountUp(pct));
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-full w-full -rotate-90">
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="7" />
        <motion.circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="#3ECF8E"
          strokeWidth="7"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c - dash }}
          transition={{ duration: 1, ease }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-xl font-bold tabular-nums text-paper">{counted}%</span>
      </div>
    </div>
  );
}

function FlowBar({
  label,
  note,
  value,
  color,
  Icon,
  total,
  currency,
  delay,
}: {
  label: string;
  note: string;
  value: number;
  color: string;
  Icon: IconCmp;
  total: number;
  currency: string;
  delay: number;
}) {
  const pct = (value / total) * 100;
  const counted = useCountUp(value, 900);
  return (
    <div>
      <div className="mb-1 flex items-center gap-2">
        <span className="text-paper/70" style={{ color }}>
          <Icon size={16} />
        </span>
        <span className="text-sm font-medium text-paper">{label}</span>
        <span className="text-xs text-muted">· {note}</span>
        <span className="ml-auto font-mono text-sm tabular-nums text-paper">
          {formatMoney(counted, currency)}
        </span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-white/5">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.9, delay, ease }}
        />
      </div>
    </div>
  );
}

function ChurnVisual({
  trades,
  holdingYears,
  lifetimeChurnCost,
  homePrice,
  salePrice,
  currency,
}: {
  trades: number;
  holdingYears: number;
  lifetimeChurnCost: number;
  homePrice: number;
  salePrice: number;
  currency: string;
}) {
  const houses = Array.from({ length: Math.min(trades, 12) }, (_, i) => i);
  const counted = useCountUp(lifetimeChurnCost, 900);
  // Churn as a share of the home's own value — makes the number land.
  const churnVsPrice = homePrice > 0 ? lifetimeChurnCost / homePrice : 0;
  return (
    <div className="mt-8 rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <div className="text-sm font-medium text-paper">
        This {formatMoney(homePrice, currency)} home, sold{" "}
        <span className="text-accent">{trades}×</span> in its life
      </div>

      {/* A row of the same house, each a trade, each re-charging fees. */}
      <div className="mt-4 flex flex-wrap items-end gap-3">
        {houses.map((i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: i * 0.07, ease }}
            className="flex flex-col items-center"
          >
            <HomeIcon size={28} className="text-accent" style={{ opacity: 1 - i * 0.05 }} />
            <span className="mt-1 font-mono text-[10px] text-muted">#{i + 1}</span>
          </motion.div>
        ))}
        {trades > 12 && <span className="pb-1 text-sm text-muted">+{trades - 12} more</span>}
      </div>

      <p className="mt-4 text-sm leading-relaxed text-paper/75">
        A home lasts ~75 years. Held {holdingYears} years at a time, this{" "}
        {formatMoney(homePrice, currency)} home changes hands about{" "}
        <span className="font-semibold text-accent">{trades} times</span> — and because each buyer
        pays more than the last, by the final sale it&apos;s priced near{" "}
        <span className="text-paper">{formatMoney(salePrice, currency)}</span>. The four walls
        produce nothing new, but every trade re-charges commission and transfer tax on that
        ever-higher price. Over its lifetime the churn alone extracts{" "}
        <span className="font-semibold text-accent">{formatMoney(counted, currency)}</span> in fees
        and taxes —{" "}
        <span className="text-paper">
          about {churnVsPrice.toFixed(1)}× the home&apos;s own price today
        </span>
        . Only the family living there changes; the institutions collecting stay the same.
      </p>
    </div>
  );
}

function ContextRow({
  title,
  icon,
  children,
}: {
  title: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border-l-2 border-accent/40 bg-white/[0.02] py-2 pl-4 pr-3">
      <div className="flex items-center gap-2 text-sm font-medium text-paper">
        {icon && <span className="text-accent">{icon}</span>}
        {title}
      </div>
      <p className="mt-1 text-sm leading-relaxed text-paper/70">{children}</p>
    </div>
  );
}
