"use client";

// A slim, sticky section nav — turns the long single scroll into something you can
// jump around and keep your place in. Scroll-spy highlights the section you're in.
// On mobile it's a horizontal scroller pinned to the top; on desktop a quiet rail.

import { useEffect, useState } from "react";

export interface NavSection {
  id: string;
  label: string;
}

export function SectionNav({ sections }: { sections: NavSection[] }) {
  const [active, setActive] = useState(sections[0]?.id ?? "");

  useEffect(() => {
    const obs = new IntersectionObserver(
      (entries) => {
        // pick the entry nearest the top that's intersecting
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActive(visible[0].target.id);
      },
      { rootMargin: "-20% 0px -70% 0px", threshold: 0 }
    );
    sections.forEach((s) => {
      const el = document.getElementById(s.id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [sections]);

  const go = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <nav
      aria-label="Sections"
      className="sticky top-0 z-30 -mx-6 mb-6 border-b border-black/10 bg-paper/80 px-6 py-2.5 backdrop-blur-md md:-mx-0 md:rounded-full md:border md:border-black/10 md:bg-white/70 md:px-2 md:py-1.5 md:shadow-sm"
    >
      <div className="flex gap-1 overflow-x-auto no-scrollbar">
        {sections.map((s) => {
          const on = active === s.id;
          return (
            <button
              key={s.id}
              onClick={() => go(s.id)}
              aria-current={on ? "true" : undefined}
              className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors duration-200 ${
                on ? "bg-accent text-white shadow-sm" : "text-ink/55 hover:text-ink hover:bg-black/[0.04]"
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
