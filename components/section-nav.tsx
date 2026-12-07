"use client";

// A slim, sticky TAB bar — the page's analysis panels are shown one at a time, so this
// is the switcher. Controlled by the parent (active + onChange). On mobile it's a
// horizontal scroller pinned to the top; on desktop a quiet pill rail. The active tab
// is kept scrolled into view so you can always see where you are.

import { useEffect, useRef } from "react";

export interface NavSection {
  id: string;
  label: string;
}

export function SectionNav({
  sections,
  active,
  onChange,
}: {
  sections: NavSection[];
  active: string;
  onChange: (id: string) => void;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  // Keep the active tab visible in the horizontal scroller (esp. on mobile).
  useEffect(() => {
    const el = scrollerRef.current?.querySelector<HTMLElement>(`[data-tab="${active}"]`);
    el?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
  }, [active]);

  return (
    <nav
      aria-label="Sections"
      role="tablist"
      className="sticky top-0 z-30 -mx-5 mb-6 border-b border-black/10 bg-paper/85 px-5 py-2.5 backdrop-blur-md sm:-mx-6 sm:px-6 md:-mx-0 md:rounded-full md:border md:border-black/10 md:bg-white/80 md:px-2 md:py-1.5 md:shadow-sm"
    >
      <div ref={scrollerRef} className="flex gap-1 overflow-x-auto no-scrollbar">
        {sections.map((s) => {
          const on = active === s.id;
          return (
            <button
              key={s.id}
              data-tab={s.id}
              role="tab"
              aria-selected={on}
              onClick={() => onChange(s.id)}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
                on ? "bg-accent text-white shadow-sm" : "text-ink/60 hover:text-ink hover:bg-black/[0.04]"
              }`}
            >
              {s.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
