"use client";

// A clean, calm accordion. One section open at a time, a custom chevron (no emoji),
// house-ease motion, and it collapses the dense analysis into something you read one
// idea at a time. Accessible: real <button>, aria-expanded, keyboard-friendly.

import { ReactNode, useId } from "react";
import { ChevronIcon } from "@/components/icons";

export interface AccordionItemDef {
  id: string;
  icon?: (p: { className?: string }) => JSX.Element;
  title: string;
  summary?: string; // a one-line "what this is" shown under the title when closed
  tone?: "default" | "warn" | "danger" | "info"; // accent colour of the left rail
  badge?: string; // a small right-aligned number, e.g. the headline figure
  children: ReactNode;
}

const TONE_RAIL: Record<NonNullable<AccordionItemDef["tone"]>, string> = {
  default: "before:bg-accent/60",
  warn: "before:bg-amber-400/70",
  danger: "before:bg-red-400/70",
  info: "before:bg-sky-400/70",
};

export function Accordion({
  items,
  openId,
  onOpen,
}: {
  items: AccordionItemDef[];
  openId: string | null;
  onOpen: (id: string | null) => void;
}) {
  return (
    <div className="space-y-2.5">
      {items.map((it) => (
        <AccordionRow
          key={it.id}
          item={it}
          open={openId === it.id}
          onToggle={() => onOpen(openId === it.id ? null : it.id)}
        />
      ))}
    </div>
  );
}

function AccordionRow({
  item,
  open,
  onToggle,
}: {
  item: AccordionItemDef;
  open: boolean;
  onToggle: () => void;
}) {
  const panelId = useId();
  const Icon = item.icon;
  const rail = TONE_RAIL[item.tone ?? "default"];
  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition-colors
        before:absolute before:left-0 before:top-0 before:h-full before:w-[3px] before:content-[''] ${rail}
        ${open ? "bg-white/[0.05]" : "hover:bg-white/[0.04]"}`}
    >
      <button
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left sm:px-5"
      >
        {Icon && (
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/[0.04] text-accent">
            <Icon className="h-4.5 w-4.5" />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-semibold leading-tight text-paper">{item.title}</span>
          {item.summary && !open && (
            <span className="mt-0.5 block truncate text-xs text-paper/55">{item.summary}</span>
          )}
        </span>
        {item.badge && (
          <span className="shrink-0 text-sm font-semibold tabular-nums text-paper/80">{item.badge}</span>
        )}
        <ChevronIcon
          className={`h-4 w-4 shrink-0 text-paper/40 transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {/* grid-rows trick → smooth height transition, house ease */}
      <div
        id={panelId}
        className="grid transition-[grid-template-rows] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
        style={{ gridTemplateRows: open ? "1fr" : "0fr" }}
      >
        <div className="overflow-hidden">
          <div className="px-4 pb-4 pt-0 sm:px-5">{item.children}</div>
        </div>
      </div>
    </div>
  );
}
