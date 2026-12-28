"use client";

// "A lifetime" — the person and the house, from child to retiree, drawn as small
// editorial figures along one horizontal path. The housing-specific milestones (the
// age you buy, the age the mortgage is gone, the age your pay stops) are tied to the
// user's REAL numbers, so the universal story lands on their own timeline.
//
// Original SVG, warm-paper editorial style (figures, a path, annotated stages). Calm
// house-ease motion; reduced-motion safe; the path scrolls horizontally on phones so
// nothing cramps.

import { motion, useReducedMotion } from "framer-motion";

const ease = [0.16, 1, 0.3, 1] as const;

interface Stage {
  key: string;
  label: string;
  age: number;
  line: string;
  kind: "life" | "buy" | "payoff" | "retire";
}

export function LifetimePanel({
  currentAge,
  termYears,
  retireAge = 65,
}: {
  currentAge: number;
  termYears: number;
  retireAge?: number;
}) {
  const reduce = useReducedMotion();

  const buyAge = Math.max(currentAge, 18);
  const payoffAge = buyAge + termYears;

  // The universal arc, with the three housing milestones placed on the real timeline.
  const stages: Stage[] = (
    [
      { key: "child", label: "A child", age: 5, line: "The house is just home — someone else carries it.", kind: "life" },
      { key: "student", label: "Student", age: 20, line: "You leave, you rent, you learn what rent costs.", kind: "life" },
      { key: "buy", label: "You buy", age: buyAge, line: `At ${buyAge} you take the loan — the bank's clock starts.`, kind: "buy" },
      { key: "parent", label: "A family", age: Math.min(payoffAge - 1, buyAge + 8), line: "The home fills up; the payment is the biggest line in the budget.", kind: "life" },
      { key: "payoff", label: "Paid off", age: payoffAge, line: `At ${payoffAge} the mortgage is gone — the house is finally yours.`, kind: "payoff" },
      { key: "retire", label: "Retire", age: retireAge, line: `At ${retireAge} the paycheque stops. Only the house's own costs remain.`, kind: "retire" },
    ] as Stage[]
  ).sort((a, b) => a.age - b.age);

  const minAge = stages[0].age;
  const maxAge = stages[stages.length - 1].age;
  const span = Math.max(1, maxAge - minAge);
  const xFor = (age: number) => 60 + ((age - minAge) / span) * 760; // viewBox 880 wide

  const color: Record<Stage["kind"], string> = {
    life: "#9a9791",
    buy: "#e4572e",
    payoff: "#2a9d6f",
    retire: "#4e79c7",
  };

  const payoffAfterRetire = payoffAge > retireAge;

  return (
    <section className="rounded-2xl border border-black/10 bg-white/80 p-5 md:p-7">
      <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-accent">A lifetime</div>
      <h3 className="mt-1.5 font-display text-[1.65rem] font-semibold leading-[1.05] tracking-[-0.02em] text-ink">
        The same house, from child to retiree
      </h3>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink/70">
        A home outlives every stage of a life. Here&apos;s the universal arc — with the three
        moments that are <span className="font-medium text-ink">yours</span>: when you buy, when the
        loan is gone, and when your pay stops.
      </p>

      {/* the journey — scrolls horizontally on small screens */}
      <div className="mt-5 -mx-1 overflow-x-auto px-1 pb-2 no-scrollbar">
        <svg viewBox="0 0 880 260" className="h-[220px] w-[760px] sm:w-full" role="img" aria-label="A life from child to retirement, with the ages you buy, pay off the mortgage, and retire">
          {/* the path */}
          <line x1="40" y1="170" x2="840" y2="170" stroke="rgba(43,43,43,0.15)" strokeWidth="2" />

          {stages.map((s, i) => {
            const x = xFor(s.age);
            const c = color[s.kind];
            const milestone = s.kind !== "life";
            const above = i % 2 === 0; // alternate labels above/below the path
            return (
              <motion.g
                key={s.key}
                initial={reduce ? false : { opacity: 0, y: 8 }}
                whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: 0.1 + i * 0.1, ease }}
              >
                {/* the figure */}
                <Figure x={x} kind={s.key} color={milestone ? c : "#6f6d66"} />

                {/* node on the path */}
                <circle cx={x} cy={170} r={milestone ? 6 : 4} fill={milestone ? c : "#c7c6c2"} />
                {milestone && <circle cx={x} cy={170} r={10} fill="none" stroke={c} strokeOpacity="0.4" strokeWidth="1.5" />}

                {/* leader + label */}
                <line x1={x} y1={above ? 150 : 180} x2={x} y2={above ? 196 : 196} stroke={c} strokeOpacity={milestone ? 0.4 : 0.2} strokeWidth="1" />
                <text x={x} y={above ? 212 : 212} textAnchor="middle" fontSize="12" fontWeight={milestone ? 700 : 600} fill={milestone ? c : "#2b2b2b"}>
                  {s.label}
                </text>
                <text x={x} y={above ? 226 : 226} textAnchor="middle" fontSize="10" fill="rgba(43,43,43,0.5)">
                  age {s.age}
                </text>
              </motion.g>
            );
          })}
        </svg>
      </div>

      {/* the three milestones in words */}
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <Milestone color={color.buy} label="You buy" age={buyAge} note="the bank's clock starts" />
        <Milestone color={color.payoff} label="Paid off" age={payoffAge} note="the house is yours" />
        <Milestone color={color.retire} label="Retire" age={retireAge} note="the paycheque stops" />
      </div>

      <p
        className={`mt-4 rounded-lg border p-3 text-xs leading-relaxed ${
          payoffAfterRetire
            ? "border-[#e4572e]/30 bg-[#e4572e]/[0.07] text-[#9a2d22]"
            : "border-[#2a9d6f]/30 bg-[#2a9d6f]/[0.08] text-[#1f6b61]"
        }`}
      >
        {payoffAfterRetire ? (
          <>
            <span className="font-semibold">Watch the order:</span> your mortgage runs to {payoffAge},
            but your pay stops at {retireAge} — that&apos;s {payoffAge - retireAge} years of payments on
            a retirement income. Buying younger, a bigger down payment, or a shorter term pulls the
            payoff back before you retire.
          </>
        ) : (
          <>
            <span className="font-semibold">Good order:</span> the loan is gone at {payoffAge}, before
            you retire at {retireAge}. The hardest years are the early ones, when almost every payment
            is the bank&apos;s — then it becomes yours.
          </>
        )}
      </p>
    </section>
  );
}

function Milestone({ color, label, age, note }: { color: string; label: string; age: number; note: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-black/10 bg-[#fbf8f2] px-3 py-2.5">
      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />
      <span className="min-w-0">
        <span className="block text-sm font-semibold text-ink">
          {label} <span className="font-mono tabular-nums" style={{ color }}>· {age}</span>
        </span>
        <span className="block text-[11px] text-ink/55">{note}</span>
      </span>
    </div>
  );
}

// Tiny editorial figures — a child, a student, an adult, a parent-with-child, an elder.
// Drawn as simple silhouettes so the row reads as a life, not icons.
function Figure({ x, kind, color }: { x: number; kind: string; color: string }) {
  const y = 170; // path line
  const head = y - 70;
  switch (kind) {
    case "child":
      return (
        <g fill={color}>
          <circle cx={x} cy={y - 34} r="7" />
          <path d={`M${x - 6} ${y - 4} Q${x} ${y - 27} ${x + 6} ${y - 4} Z`} />
        </g>
      );
    case "student":
      return (
        <g fill={color}>
          <circle cx={x} cy={head + 6} r="8" />
          {/* mortarboard */}
          <path d={`M${x - 11} ${head} L${x} ${head - 5} L${x + 11} ${head} L${x} ${head + 5} Z`} />
          <path d={`M${x - 7} ${y - 4} Q${x} ${head + 16} ${x + 7} ${y - 4} Z`} />
        </g>
      );
    case "buy":
      return (
        <g fill={color}>
          <circle cx={x} cy={head + 2} r="8.5" />
          <path d={`M${x - 8} ${y - 4} Q${x} ${head + 12} ${x + 8} ${y - 4} Z`} />
          {/* a key in hand */}
          <circle cx={x + 11} cy={y - 26} r="2.6" fill="none" stroke={color} strokeWidth="1.6" />
          <line x1={x + 11} y1={y - 23} x2={x + 11} y2={y - 16} stroke={color} strokeWidth="1.6" />
        </g>
      );
    case "parent":
      return (
        <g fill={color}>
          <circle cx={x - 5} cy={head + 2} r="8" />
          <path d={`M${x - 13} ${y - 4} Q${x - 5} ${head + 12} ${x + 3} ${y - 4} Z`} />
          {/* small child beside */}
          <circle cx={x + 10} cy={y - 26} r="5" />
          <path d={`M${x + 6} ${y - 4} Q${x + 10} ${y - 22} ${x + 14} ${y - 4} Z`} />
        </g>
      );
    case "payoff":
      return (
        <g fill={color}>
          <circle cx={x} cy={head + 2} r="8.5" />
          <path d={`M${x - 8} ${y - 4} Q${x} ${head + 12} ${x + 8} ${y - 4} Z`} />
          {/* a little house they now own, above */}
          <path d={`M${x - 7} ${head - 10} L${x} ${head - 18} L${x + 7} ${head - 10} Z`} fill="none" stroke={color} strokeWidth="1.5" />
          <rect x={x - 5} y={head - 10} width="10" height="8" fill="none" stroke={color} strokeWidth="1.5" />
        </g>
      );
    case "retire":
      return (
        <g fill={color}>
          <circle cx={x} cy={head + 4} r="8" />
          <path d={`M${x - 7} ${y - 4} Q${x} ${head + 14} ${x + 7} ${y - 4} Z`} />
          {/* a cane */}
          <path d={`M${x + 10} ${y - 30} q4 0 4 4 l0 22`} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" />
        </g>
      );
    default:
      return null;
  }
}
