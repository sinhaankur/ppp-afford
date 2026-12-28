// The Explore step's table of contents. Three chapters, eight topics — one flat
// list so the sidebar, the mobile chips and the prev/next pager share one source.

export interface ExplorePanel {
  id: string;
  label: string;
}

export interface ExploreGroup {
  id: string;
  label: string;
  blurb: string;
  panels: ExplorePanel[];
}

export const EXPLORE_GROUPS: ExploreGroup[] = [
  {
    id: "money",
    label: "Your money",
    blurb: "Where the money goes, and who really lives here",
    panels: [
      { id: "flow", label: "How it connects" },
      { id: "household", label: "Who lives here" },
      { id: "lifetime", label: "A lifetime" },
    ],
  },
  {
    id: "market",
    label: "The market",
    blurb: "The country, the lenders, and the long game",
    panels: [
      { id: "markets", label: "Markets" },
      { id: "live", label: "Country, live" },
      { id: "rent-vs-own", label: "Rent vs own" },
      { id: "machine", label: "The machine" },
      { id: "bank", label: "How the bank earns" },
    ],
  },
  {
    id: "work",
    label: "Can you work there?",
    blurb: "Your profession, the job market, and whether your qualifications count",
    panels: [{ id: "work", label: "Work & credentials" }],
  },
  {
    id: "home",
    label: "A specific home",
    blurb: "Paste a real listing and drill into it",
    panels: [{ id: "property", label: "Paste a listing" }],
  },
];

export const EXPLORE_PANELS = EXPLORE_GROUPS.flatMap((g) =>
  g.panels.map((p) => ({ ...p, group: g.id, groupLabel: g.label }))
);
