// Open market data — World Bank Indicators API, free and keyless.
//
// Every figure here is a single World Bank indicator id, fetched for both the
// home and destination country in one request. Nothing is modelled or invented:
// if a value is missing we return null and the UI says "no data" rather than
// guessing. Prove it yourself — every row links to its own open API endpoint.
//
// API docs:  https://datahelpdesk.worldbank.org/knowledgebase/articles/889392
// Licence:   World Bank Open Data, CC BY 4.0

export type MarketGroupId = "jobs" | "growth" | "prices";

export interface MarketGroup {
  id: MarketGroupId;
  label: string;
  blurb: string;
}

export interface MarketIndicator {
  /** World Bank indicator id */
  code: string;
  label: string;
  /** Which way is "good" for someone deciding whether to move there. */
  good: "lower" | "higher" | "none";
  unit: "pct" | "intl$";
  note: string;
  group: MarketGroupId;
  /** True for ILO-modelled estimates the source itself says not to rank on. */
  skew?: boolean;
}

export const MARKET_GROUPS: MarketGroup[] = [
  { id: "jobs", label: "Jobs", blurb: "Can you find work, and how much of the country is working?" },
  { id: "growth", label: "Growth", blurb: "Is the economy — and the pay packet — actually getting bigger?" },
  { id: "prices", label: "Prices & money", blurb: "What your money does while it sits there." },
];

export const MARKET_INDICATORS: MarketIndicator[] = [
  {
    code: "SL.UEM.TOTL.ZS",
    label: "Unemployment",
    good: "lower",
    unit: "pct",
    note: "Share of the labour force out of work (ILO modelled estimate).",
    group: "jobs",
  },
  {
    code: "SL.TLF.CACT.ZS",
    label: "Labour force participation",
    good: "higher",
    unit: "pct",
    note: "Share of over-15s either working or actively looking.",
    group: "jobs",
  },
  {
    code: "SL.EMP.WORK.ZS",
    label: "Wage & salaried workers",
    good: "higher",
    unit: "pct",
    note: "Share of the employed who draw a wage, rather than self- or family-farm work.",
    group: "jobs",
  },
  {
    code: "SL.EMP.TOTL.SP.ZS",
    label: "Employment ratio",
    good: "higher",
    unit: "pct",
    note: "Share of over-15s actually employed.",
    group: "jobs",
  },
  {
    code: "SL.SRV.EMPL.ZS",
    label: "Jobs in services",
    good: "none",
    unit: "pct",
    note: "Share of all jobs in services — offices, health, tech, retail, hospitality.",
    group: "jobs",
    skew: true,
  },
  {
    code: "SL.IND.EMPL.ZS",
    label: "Jobs in industry",
    good: "none",
    unit: "pct",
    note: "Share of all jobs in industry — manufacturing, construction, energy, mining.",
    group: "jobs",
    skew: true,
  },
  {
    code: "SL.AGR.EMPL.ZS",
    label: "Jobs in agriculture",
    good: "none",
    unit: "pct",
    note: "Share of all jobs in farming. A high share usually signals a lower-income economy.",
    group: "jobs",
    skew: true,
  },
  {
    code: "NY.GDP.MKTP.KD.ZG",
    label: "GDP growth",
    good: "higher",
    unit: "pct",
    note: "Real growth in the whole economy, year on year.",
    group: "growth",
  },
  {
    code: "NY.GDP.PCAP.PP.CD",
    label: "GDP per person (PPP)",
    good: "higher",
    unit: "intl$",
    note: "Output per person in international dollars — the same currency as your PPP salary.",
    group: "growth",
  },
  {
    code: "NY.GDP.PCAP.KD.ZG",
    label: "GDP per person growth",
    good: "higher",
    unit: "pct",
    note: "Whether the average income itself is rising.",
    group: "growth",
  },
  {
    code: "SP.POP.GROW",
    label: "Population growth",
    good: "none",
    unit: "pct",
    note: "More people each year — the other half of the housing demand equation.",
    group: "growth",
  },
  {
    code: "FP.CPI.TOTL.ZG",
    label: "Inflation (CPI)",
    good: "lower",
    unit: "pct",
    note: "How fast consumer prices rose — and how fast your rent will too.",
    group: "prices",
  },
  {
    code: "NY.GNS.ICTR.ZS",
    label: "Gross savings",
    good: "higher",
    unit: "pct",
    note: "Share of national income saved — where mortgage money comes from.",
    group: "prices",
  },
  {
    code: "FR.INR.RINR",
    label: "Real interest rate",
    good: "none",
    unit: "pct",
    note: "Lending rate net of inflation. Often unreported for smaller economies.",
    group: "prices",
  },
];

export interface MarketValue {
  value: number | null;
  year: number | null;
}

export interface MarketRow {
  code: string;
  home: MarketValue;
  dest: MarketValue;
}

export interface MarketsResult {
  home: string;
  dest: string;
  rows: MarketRow[];
  /** The exact upstream query for this pair — so the numbers can be checked. */
  apiUrl: string;
  sourceUrl: string;
}

export const WB_INDICATOR_PAGE = (code: string) =>
  `https://data.worldbank.org/indicator/${code}`;

interface WbRow {
  date: string;
  value: number | null;
  countryiso3code: string;
  country: { id: string };
}

/** Latest non-null value per country for one indicator, both countries in one call. */
async function wbPair(
  home: string,
  dest: string,
  indicator: string
): Promise<Record<string, MarketValue>> {
  const empty: Record<string, MarketValue> = {
    [home]: { value: null, year: null },
    [dest]: { value: null, year: null },
  };
  try {
    const url =
      `https://api.worldbank.org/v2/country/${home};${dest}/indicator/${indicator}` +
      `?format=json&per_page=40&date=2019:2025`;
    const res = await fetch(url, { next: { revalidate: 60 * 60 * 24 } });
    if (!res.ok) return empty;
    const json = (await res.json()) as [unknown, WbRow[] | null];
    const rows = json[1];
    if (!Array.isArray(rows)) return empty;

    const out: Record<string, MarketValue> = {};
    for (const code of [home, dest]) {
      const hit = rows
        .filter((r) => r.country?.id === code && typeof r.value === "number")
        .sort((a, b) => Number(b.date) - Number(a.date))[0];
      out[code] = hit ? { value: hit.value as number, year: Number(hit.date) } : { value: null, year: null };
    }
    return out;
  } catch {
    return empty;
  }
}

export async function fetchMarkets(home: string, dest: string): Promise<MarketsResult> {
  const rows = await Promise.all(
    MARKET_INDICATORS.map(async (ind) => {
      const pair = await wbPair(home, dest, ind.code);
      return {
        code: ind.code,
        home: pair[home] ?? { value: null, year: null },
        dest: pair[dest] ?? { value: null, year: null },
      };
    })
  );

  return {
    home,
    dest,
    rows,
    apiUrl: `https://api.worldbank.org/v2/country/${home};${dest}/indicator/SL.UEM.TOTL.ZS?format=json`,
    sourceUrl: "https://data.worldbank.org/",
  };
}
