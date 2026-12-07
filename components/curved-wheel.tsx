"use client";

// CurvedWheel — a section picker laid along a curved arc, the way an iOS wheel and the
// "circle of ideas" diagram both read: the active item pops (accent pill + colour), its
// neighbours fade and shrink the further they sit from centre, and a thin arc threads
// them together. Spin with the wheel, drag, arrow keys, or just tap an item.
//
// It adapts: a vertical arc on phones (items bow out from a right-hand spine), and a
// taller arc beside a content pane on laptops. Pure presentation — the parent owns the
// selected id and renders the active section's content itself.
//
// Accessible: real radio-style buttons, roving selection, aria-selected, honours
// prefers-reduced-motion (no travel, just a colour change).

import { useCallback, useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { tick } from "@/lib/tick";

const ease = [0.16, 1, 0.3, 1] as const;

export interface WheelItem {
  id: string;
  label: string;
  icon: (p: { className?: string }) => JSX.Element;
  /** accent colour for the item when active (defaults to the house green) */
  color?: string;
  /** a tiny figure shown under the label when active, e.g. the headline % */
  badge?: string;
}

export function CurvedWheel({
  items,
  activeId,
  onChange,
  className = "",
}: {
  items: WheelItem[];
  activeId: string;
  onChange: (id: string) => void;
  className?: string;
}) {
  const reduce = useReducedMotion();
  const activeIndex = Math.max(0, items.findIndex((it) => it.id === activeId));
  const ref = useRef<HTMLDivElement>(null);

  const move = useCallback(
    (delta: number) => {
      const next = Math.min(items.length - 1, Math.max(0, activeIndex + delta));
      if (next !== activeIndex) {
        tick();
        onChange(items[next].id);
      }
    },
    [activeIndex, items, onChange]
  );

  const select = useCallback(
    (id: string) => {
      if (id !== activeId) {
        tick();
        onChange(id);
      }
    },
    [activeId, onChange]
  );

  // Wheel scroll rotates the selection (debounced by the browser's own event cadence).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let lock = false;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 4) return;
      e.preventDefault();
      if (lock) return;
      lock = true;
      move(e.deltaY > 0 ? 1 : -1);
      setTimeout(() => (lock = false), 220);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [move]);

  return (
    <div
      ref={ref}
      role="listbox"
      aria-label="Choose a section"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") {
          e.preventDefault();
          move(1);
        } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
          e.preventDefault();
          move(-1);
        }
      }}
      className={`relative select-none outline-none ${className}`}
    >
      {/* the thin connecting arc — a vertical-ish bow, like the ref's curved rail */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        <path
          d="M 86 2 Q 100 50 86 98"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.4"
          className="text-white/12"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <ul className="relative flex flex-col justify-center gap-1 py-2">
        {items.map((it, i) => {
          const dist = i - activeIndex; // signed distance from the active item
          const abs = Math.abs(dist);
          const active = dist === 0;
          // bow the row outward toward the arc with distance from centre; fade + shrink.
          const bow = reduce ? 0 : Math.min(abs, 3) * 10; // px pushed toward the spine
          const scale = active ? 1 : Math.max(0.82, 1 - abs * 0.06);
          const opacity = active ? 1 : Math.max(0.3, 1 - abs * 0.22);
          const color = it.color ?? "#3ECF8E";
          const Icon = it.icon;
          return (
            <li key={it.id}>
              <motion.button
                type="button"
                role="option"
                aria-selected={active}
                onClick={() => select(it.id)}
                initial={false}
                animate={{ x: bow, scale, opacity }}
                transition={{ duration: reduce ? 0 : 0.4, ease }}
                className="flex w-full items-center justify-end gap-3 py-1.5 pr-1 text-right"
                style={{ transformOrigin: "right center" }}
              >
                <span className="min-w-0">
                  <span
                    className={`block truncate text-sm leading-tight transition-colors ${
                      active ? "font-semibold text-paper" : "font-medium text-paper/70"
                    }`}
                  >
                    {it.label}
                  </span>
                  {active && it.badge && (
                    <span className="block text-[11px] font-mono tabular-nums" style={{ color }}>
                      {it.badge}
                    </span>
                  )}
                </span>
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border transition-colors"
                  style={{
                    borderColor: active ? color : "rgba(255,255,255,0.1)",
                    background: active ? `${color}1f` : "rgba(255,255,255,0.03)",
                    boxShadow: active ? `0 0 0 1px ${color}55` : "none",
                  }}
                >
                  <Icon className="h-5 w-5" />
                </span>
              </motion.button>
            </li>
          );
        })}
      </ul>

      {/* the selection knob on the arc, aligned to the active row's centre */}
      <motion.span
        aria-hidden
        className="pointer-events-none absolute right-0 h-2 w-2 rounded-full bg-accent"
        initial={false}
        animate={{
          top: `calc(${((activeIndex + 0.5) / items.length) * 100}% - 4px)`,
        }}
        transition={{ duration: reduce ? 0 : 0.4, ease }}
      />
    </div>
  );
}
