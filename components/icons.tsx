// Custom inline line icons — stroke 1.5, currentColor, 24×24 viewBox.
// No emoji, no icon-font dependency. House rule: custom SVG marks only.
// Each is a function component taking standard SVG props (className, etc.).

import { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function base({ size = 20, ...props }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.5,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

/** A home / roof — the house itself. */
export function HomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6 10v9h12v-9" />
      <path d="M10 19v-5h4v5" />
    </svg>
  );
}

/** Two arrows swapping — switch the From and To ends of a move. */
export function SwapIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 4 4 7l3 3" />
      <path d="M4 7h13" />
      <path d="m17 20 3-3-3-3" />
      <path d="M20 17H7" />
    </svg>
  );
}

/** A briefcase — work / profession / the job market. */
export function BriefcaseIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="7" width="18" height="13" rx="2" />
      <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      <path d="M3 12h18" />
    </svg>
  );
}

/** A shield — insurance / protection. */
export function ShieldIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3 5 5.5v5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9v-5L12 3Z" />
      <path d="m9 11.5 2 2 4-4" />
    </svg>
  );
}

/** Scales of justice — property tax / assessment. */
export function ScalesIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3v17" />
      <path d="M6 20h12" />
      <path d="M5 6h14" />
      <path d="M5 6 2.5 12h5L5 6Z" />
      <path d="M19 6l-2.5 6h5L19 6Z" />
    </svg>
  );
}

/** A wrench — maintenance / repairs. */
export function WrenchIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M15.5 4.5a4 4 0 0 0-5 5l-6 6a1.8 1.8 0 0 0 2.5 2.5l6-6a4 4 0 0 0 5-5l-2.6 2.6-2.2-.4-.4-2.2 2.7-2.4Z" />
    </svg>
  );
}

/** Stacked coins — opportunity cost / money over time. */
export function CoinsIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <ellipse cx="9" cy="6" rx="5" ry="2.2" />
      <path d="M4 6v4c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2V6" />
      <path d="M4 10v4c0 1.2 2.2 2.2 5 2.2 1 0 1.9-.1 2.7-.4" />
      <ellipse cx="16" cy="15" rx="5" ry="2.2" />
      <path d="M11 15v3c0 1.2 2.2 2.2 5 2.2s5-1 5-2.2v-3" />
    </svg>
  );
}

/** People in a block — neighbourhood / crime level. */
export function CrimeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8" r="2.5" />
      <path d="M4.5 19a4.5 4.5 0 0 1 9 0" />
      <circle cx="17" cy="9" r="2" />
      <path d="M15 19a4 4 0 0 1 6-3.2" />
    </svg>
  );
}

/** A building with units — HOA / strata. */
export function BuildingIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16" />
      <path d="M15 11h3a1 1 0 0 1 1 1v9" />
      <path d="M3 21h18" />
      <path d="M8 8h1M11 8h1M8 12h1M11 12h1M8 16h1M11 16h1" />
    </svg>
  );
}

/** A lightning bolt — extra utilities. */
export function BoltIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M13 3 5 13h5l-1 8 8-10h-5l1-8Z" />
    </svg>
  );
}

/** Two arrows crossing — the rent-vs-own comparison. */
export function CompareIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h11l-3-3M20 17H9l3 3" />
    </svg>
  );
}

/** A key — ownership. */
export function KeyIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="8" r="4" />
      <path d="m11 11 8 8M16 16l2-2M18 18l2-2" />
    </svg>
  );
}

/** A trending-up line — rising cost. */
export function TrendUpIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 17 9 11l4 4 8-8" />
      <path d="M16 7h5v5" />
    </svg>
  );
}

/** A bank building with columns — the lender. */
export function BankIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 9 12 4l9 5" />
      <path d="M4 9h16" />
      <path d="M5 9v8M9.5 9v8M14.5 9v8M19 9v8" />
      <path d="M3 20h18M3.5 17h17" />
    </svg>
  );
}

/** A handshake-ish tag — the agents / commission. */
export function TagIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 4h7l9 9-7 7-9-9V4Z" />
      <circle cx="8" cy="8" r="1.4" />
    </svg>
  );
}

/** A government / civic dome — the state / transfer tax. */
export function CivicIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 3c2 1.5 3 3 3 4H9c0-1 1-2.5 3-4Z" />
      <path d="M5 11h14" />
      <path d="M6 11v7M10 11v7M14 11v7M18 11v7" />
      <path d="M4 18h16M4 21h16" />
    </svg>
  );
}

/** An external-link arrow — opens a portal in a new tab. */
export function ExternalIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 4h6v6" />
      <path d="M20 4 11 13" />
      <path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

/** A magnifier over a house — check a specific listing. */
export function SearchHomeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 11 10 6l6 5" />
      <path d="M6 10v7h8v-3" />
      <circle cx="16.5" cy="16.5" r="3" />
      <path d="m19 19 2.5 2.5" />
    </svg>
  );
}

/** A person — equity / you. */
export function UserIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="8" r="3.2" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </svg>
  );
}

export const COST_ICONS: Record<string, (p: IconProps) => JSX.Element> = {
  tax: ScalesIcon,
  insurance: ShieldIcon,
  maintenance: WrenchIcon,
  hoa: BuildingIcon,
  utilities: BoltIcon,
};

/** A chevron — accordion open/close. Rotate with a class, no emoji. */
export function ChevronIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

/** A clock — the time a commute / a mortgage term eats. */
export function ClockIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

/** A road / commute — distance to work. */
export function RoadIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 20 9 4" />
      <path d="M18 20 15 4" />
      <path d="M12 6v2" />
      <path d="M12 11v2" />
      <path d="M12 16v2" />
    </svg>
  );
}

/** A rising life/age arc — the buyer's income over a lifetime. */
export function LifeArcIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 18c3 0 4-9 7-9s3 6 5 6 3-4 6-4" />
      <circle cx="3" cy="18" r="1.1" fill="currentColor" stroke="none" />
      <circle cx="21" cy="11" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  );
}

/** A house with a crack — the house aging / wearing out. */
export function HouseAgeIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 11.5 12 4l8 7.5" />
      <path d="M6 10v9h12v-9" />
      <path d="M12 10v3l-1.5 2 1.5 2" />
    </svg>
  );
}

/** Two converging timelines — the life-cycle comparison. */
export function TimelinesIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 7h18" />
      <path d="M3 17h18" />
      <path d="M16 7c0 5-9 5-9 10" opacity="0.5" />
    </svg>
  );
}

/** A column building — the municipality / city hall. */
export function CityHallIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 10 12 5l8 5" />
      <path d="M5 10v9h14v-9" />
      <path d="M8 12v5M12 12v5M16 12v5" />
      <path d="M3.5 20h17" />
    </svg>
  );
}

/** Stacked ground / a plot — the land itself. */
export function LandIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 15c3-2 5-2 9 0s6 2 9 0" />
      <path d="M3 19c3-2 5-2 9 0s6 2 9 0" />
      <path d="M12 5v6M9.5 7.5 12 5l2.5 2.5" />
    </svg>
  );
}

/** People / household — single vs dual income, a family. */
export function HouseholdIcon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="8" cy="8" r="2.6" />
      <circle cx="16" cy="9" r="2.1" />
      <path d="M3.5 19a4.5 4.5 0 0 1 9 0" />
      <path d="M13.5 19a4 4 0 0 1 7 0" />
    </svg>
  );
}
