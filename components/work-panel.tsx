"use client";

// Work & credentials — "can I actually practise my profession there?"
//
// Two honest halves:
//   • CREDENTIALS — the gap between the LEGAL right to work (your visa) and ACTUALLY
//     being allowed to practise a regulated profession (recognition + a license).
//     Steps are the near-universal pattern; the country's real official portal is
//     linked for the exact rules. Guidance, not legal advice — verified at source.
//   • THE JOB MARKET — where the jobs actually are, by sector, from live World Bank
//     employment data (industry vs services vs agriculture). Marked "modelled" where
//     the source itself says not to rank on it.

import { useEffect, useMemo, useState } from "react";
import { Country } from "@/lib/countries";
import {
  PROFESSIONS,
  findProfession,
  portalFor,
  recognitionSteps,
} from "@/lib/professions";
import { MarketsResult, MarketValue } from "@/lib/markets";
import { BriefcaseIcon, ScalesIcon, KeyIcon, ExternalIcon } from "@/components/icons";
import { cn } from "@/lib/utils";

const SECTOR_CODES = [
  { code: "SL.SRV.EMPL.ZS", label: "Services", hint: "offices, health, tech, retail" },
  { code: "SL.IND.EMPL.ZS", label: "Industry", hint: "making, building, energy" },
  { code: "SL.AGR.EMPL.ZS", label: "Agriculture", hint: "farming & land" },
];

export function WorkPanel({ home, dest }: { home: Country; dest: Country }) {
  const [profId, setProfId] = useState("nurse");
  const [data, setData] = useState<MarketsResult | null>(null);
  const [failed, setFailed] = useState(false);

  const prof = findProfession(profId)!;
  const portal = portalFor(dest.code);
  const samePlace = home.code === dest.code;
  const steps = recognitionSteps(prof.label, dest.name);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setFailed(false);
    fetch(`/api/markets?home=${home.code}&dest=${dest.code}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("bad"))))
      .then((json: MarketsResult) => !cancelled && setData(json))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [home.code, dest.code]);

  const sector = useMemo(() => {
    const valueOf = (code: string): MarketValue =>
      data?.rows.find((r) => r.code === code)?.dest ?? { value: null, year: null };
    return SECTOR_CODES.map((s) => ({ ...s, ...valueOf(s.code) }));
  }, [data]);

  const sectorYear = sector.find((s) => s.year)?.year ?? null;

  return (
    <section aria-labelledby="work-title">
      <header className="border-b border-ink/10 pb-4">
        <div className="font-mono text-[10px] uppercase tracking-[0.22em] text-accent">
          Can you work there?
        </div>
        <h2
          id="work-title"
          className="mt-1.5 font-display text-[1.7rem] font-semibold leading-none tracking-[-0.02em] text-ink"
        >
          {samePlace ? `Working in ${dest.name}` : `Your profession in ${dest.name}`}
        </h2>
        <p className="mt-3 max-w-2xl text-[13px] leading-relaxed text-ink/70">
          A home you can afford is worthless if you can&apos;t earn there. Two different questions
          sit behind that: the <span className="font-medium text-ink">legal right to work</span> (a
          visa) and <span className="font-medium text-ink">actually being allowed to practise</span>{" "}
          your profession (recognition + a license). They are not the same thing.
        </p>
      </header>

      {/* Profession picker */}
      <div className="mt-5">
        <label htmlFor="profession" className="text-[13px] font-medium text-ink">
          I work as a…
        </label>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {PROFESSIONS.map((p) => {
            const on = p.id === profId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setProfId(p.id)}
                aria-pressed={on}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-[12px] font-medium transition-colors duration-150 ease-house",
                  on
                    ? "border-ink bg-ink text-paper"
                    : "border-ink/15 bg-white text-ink/70 hover:border-ink/40 hover:text-ink"
                )}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* The legal-vs-practise verdict for this profession */}
      <div
        className={cn(
          "mt-5 overflow-hidden rounded-2xl border",
          prof.regulated ? "border-accent/25 bg-accent/[0.05]" : "border-felt/25 bg-felt/[0.05]"
        )}
      >
        <div className="flex items-start gap-3 p-4 sm:p-5">
          <span
            className={cn(
              "grid h-10 w-10 shrink-0 place-items-center rounded-xl",
              prof.regulated ? "bg-accent/15 text-accent" : "bg-felt/15 text-felt"
            )}
          >
            {prof.regulated ? <KeyIcon size={18} /> : <BriefcaseIcon size={18} />}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15px] font-semibold text-ink">{prof.label}</h3>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
                  prof.regulated ? "bg-accent/15 text-accent" : "bg-felt/15 text-felt"
                )}
              >
                {prof.regulated ? "Regulated — a license gates practice" : "Usually unregulated"}
              </span>
            </div>
            <p className="mt-1.5 text-[12.5px] leading-relaxed text-ink/75">{prof.note}</p>
          </div>
        </div>
      </div>

      {/* Recognition steps — only for regulated professions */}
      {prof.regulated && (
        <div className="mt-5">
          <h3 className="flex items-center gap-2 text-[13px] font-semibold text-ink">
            <ScalesIcon size={15} className="text-ink/50" />
            Getting recognised in {dest.name} — the usual shape
          </h3>
          <ol className="mt-3 space-y-0">
            {steps.map((s, i) => {
              const last = i === steps.length - 1;
              return (
                <li key={s.key} className="flex gap-3.5">
                  <div className="flex flex-col items-center">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-ink/[0.06] font-mono text-[12px] font-semibold text-ink/70 ring-1 ring-inset ring-ink/10">
                      {i + 1}
                    </span>
                    {!last && <span className="my-1 w-0.5 flex-1 rounded-full bg-ink/10" style={{ minHeight: 16 }} />}
                  </div>
                  <div className={cn("min-w-0 flex-1", last ? "" : "pb-3.5")}>
                    <div className="text-[13px] font-semibold text-ink">{s.title}</div>
                    <p className="mt-0.5 text-[12px] leading-relaxed text-ink/65">{s.body}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {/* The official portal for this country — always, so the exact rules are one click away */}
      <div className="mt-5 rounded-2xl border border-ink/10 bg-sheet/85 p-4 sm:p-5">
        <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-ink/50">
          Where to check the real rules
        </div>
        <div className="mt-1.5 text-[13px] font-semibold text-ink">{portal.authority}</div>
        <p className="mt-1.5 text-[12px] leading-relaxed text-ink/70">{portal.process}</p>
        <a
          href={portal.url}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-felt px-4 py-2 text-[12.5px] font-semibold text-paper transition-colors hover:bg-felt-deep"
        >
          {portal.urlLabel}
          <ExternalIcon size={13} />
        </a>
      </div>

      {/* Where the jobs actually are — industry vs population, live */}
      <div className="mt-6">
        <h3 className="text-[13px] font-semibold text-ink">
          Where the jobs are in {dest.name}
        </h3>
        <p className="mt-1 text-[12px] leading-relaxed text-ink/65">
          The share of all jobs in each broad sector — the shape of the economy you&apos;d be
          joining. {sectorYear ? `World Bank / ILO, ${sectorYear}.` : "From live World Bank data."}
        </p>

        {failed ? (
          <p className="mt-3 rounded-2xl border border-ink/10 bg-sheet/70 p-4 text-[13px] text-ink/70">
            The open data feed didn&apos;t answer. Nothing here is guessed — try again in a moment.
          </p>
        ) : (
          <div className="mt-3 space-y-2.5">
            {sector.map((s) => (
              <div key={s.code} className="flex items-center gap-3">
                <span className="w-24 shrink-0 text-[12px] font-medium text-ink">{s.label}</span>
                <div className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-ink/[0.07]">
                  {s.value != null && (
                    <div
                      className="h-full rounded-full bg-accent transition-[width] duration-500 ease-house"
                      style={{ width: `${Math.max(1.5, Math.min(100, s.value))}%` }}
                    />
                  )}
                </div>
                <span className="w-14 shrink-0 text-right font-mono text-[12px] font-medium tabular-nums text-ink">
                  {data ? (s.value != null ? `${s.value.toFixed(0)}%` : "n/a") : "…"}
                </span>
              </div>
            ))}
          </div>
        )}

        <p className="mt-3 flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] p-3 text-[11px] leading-relaxed text-amber-800">
          <span className="mt-0.5 shrink-0 font-mono text-[9px] font-semibold uppercase tracking-wide">
            ≈ modelled
          </span>
          <span>
            These sector splits are ILO-modelled estimates. The source itself advises against ranking
            countries on them — read the shape, not the exact figure. Sector detail by occupation
            isn&apos;t in open data, so your own field may differ from the whole-economy picture.
          </span>
        </p>
      </div>

      <footer className="mt-6 rounded-2xl border border-ink/10 bg-sheet/70 p-4 text-[11px] leading-relaxed text-ink/65">
        Guidance, not legal or immigration advice. Credential-recognition rules change and often vary
        by region within a country — always confirm with the official body linked above before you
        count on anything. Job-market figures: World Bank Open Data (CC BY 4.0), ILO-modelled.
      </footer>
    </section>
  );
}
