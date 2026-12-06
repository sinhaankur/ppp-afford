"use client";

// Payment teardown — the monthly payment taken APART into its stacked layers, so you
// see at a glance what each dollar is for and who gets it. One horizontal bar split
// proportionally; a legend below; tap a layer to open its section. The mortgage is
// split into interest (the bank) vs principal (equity you keep) so "what's actually
// yours" is visible, not hidden inside "mortgage".

import { useState } from "react";
import { formatMoney } from "@/lib/format";
import { HouseAnalysisResult } from "@/lib/house-analysis";

interface Layer {
  key: string;
  label: string;
  monthly: number;
  color: string;
  who: string;
}

export function PaymentTeardown({
  r,
  currency,
  onJump,
}: {
  r: HouseAnalysisResult;
  currency: string;
  onJump: (section: string) => void;
}) {
  const [hover, setHover] = useState<string | null>(null);
  const fmt = (n: number) => formatMoney(n, currency);

  // Build the layers from the real result. Split the mortgage into interest + equity.
  const layers: Layer[] = [];
  if (r.bank) {
    layers.push({
      key: "interest",
      label: "Interest",
      monthly: r.bank.firstYearInterest / 12,
      color: "#fca5a5",
      who: "the bank",
    });
    layers.push({
      key: "equity",
      label: "Equity",
      monthly: r.bank.firstYearPrincipal / 12,
      color: "#3ecf8e",
      who: "you keep",
    });
  }
  const palette: Record<string, { color: string; who: string }> = {
    tax: { color: "#fcd34d", who: "the city" },
    insurance: { color: "#7dd3fc", who: "the insurer" },
    maintenance: { color: "#d8b4fe", who: "upkeep" },
    hoa: { color: "#f0abfc", who: "the board" },
    utilities: { color: "#a5b4fc", who: "utilities" },
    commute: { color: "#fdba74", who: "getting to work" },
    rent: { color: "#fca5a5", who: "the landlord" },
    "renters-insurance": { color: "#7dd3fc", who: "the insurer" },
  };
  for (const f of r.factors) {
    if (f.key === "mortgage") continue; // already split into interest + equity
    const p = palette[f.key] ?? { color: "#94a3b8", who: "" };
    layers.push({ key: f.key, label: f.label.replace(/ \(.*\)/, ""), monthly: f.monthly, color: p.color, who: p.who });
  }

  const total = layers.reduce((s, l) => s + l.monthly, 0);
  if (total <= 0) return null;

  const sectionFor = (key: string) =>
    key === "interest" || key === "equity" ? "bank" : key === "tax" ? "tax" : "factors";

  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-4">
      <div className="flex items-baseline justify-between">
        <span className="text-xs font-mono uppercase tracking-wider text-paper/50">What you pay / month</span>
        <span className="text-2xl font-semibold tabular-nums">{fmt(total)}</span>
      </div>

      {/* the stacked bar */}
      <div className="mt-3 flex h-9 w-full overflow-hidden rounded-lg">
        {layers.map((l) => {
          const pct = (l.monthly / total) * 100;
          const dim = hover && hover !== l.key;
          return (
            <button
              key={l.key}
              onClick={() => onJump(sectionFor(l.key))}
              onMouseEnter={() => setHover(l.key)}
              onMouseLeave={() => setHover(null)}
              title={`${l.label}: ${fmt(l.monthly)}/mo → ${l.who}`}
              className="group relative h-full transition-[opacity,filter] duration-200"
              style={{ width: `${pct}%`, background: l.color, opacity: dim ? 0.4 : 1 }}
            >
              {pct > 10 && (
                <span className="absolute inset-0 grid place-items-center text-[10px] font-semibold text-black/70">
                  {Math.round(pct)}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* legend */}
      <div className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1.5 sm:grid-cols-3">
        {layers.map((l) => {
          const dim = hover && hover !== l.key;
          return (
            <button
              key={l.key}
              onClick={() => onJump(sectionFor(l.key))}
              onMouseEnter={() => setHover(l.key)}
              onMouseLeave={() => setHover(null)}
              className={`flex items-center gap-2 text-left transition-opacity ${dim ? "opacity-40" : ""}`}
            >
              <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: l.color }} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs text-paper/80">{l.label}</span>
                <span className="block text-[10px] text-paper/45">{l.who}</span>
              </span>
              <span className="text-xs font-semibold tabular-nums text-paper/70">{fmt(l.monthly)}</span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-paper/55 leading-relaxed">
        Only the <span className="text-accent font-medium">equity</span> slice becomes yours. Everything
        else is the cost of holding the home — tap any slice to see how it works.
      </p>
    </div>
  );
}
