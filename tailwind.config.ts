import type { Config } from "tailwindcss";

// "Avenir Next" is only installed on Apple systems, so it leads the stack and
// Figtree (loaded in app/layout.tsx as --font-avenir-fallback) stands in for
// everyone else. Avenir and Helvetica Neue cover older macOS.
const avenirNext = [
  '"Avenir Next"',
  "Avenir",
  "var(--font-avenir-fallback)",
  '"Helvetica Neue"',
  "system-ui",
  "sans-serif",
];

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        // small-phone breakpoint, so number rows can collapse on the narrowest screens.
        xs: "420px",
      },
      colors: {
        // Board-game palette: paper sheet on a bottle-green felt table, charcoal-green
        // ink, brick red for "the house", gold for everything you earn.
        ink: "#1F2B24",
        paper: "#F2E9D8", // the board (page sheet)
        sheet: "#FBF6EA", // cards lying on the board
        accent: "#BE3A2B", // brick red — the one punch colour
        gold: "#D7A03A",
        "gold-deep": "#86621A", // gold that passes contrast on paper
        felt: "#123B2F", // the table
        "felt-deep": "#0B2A21",
        muted: "#6E6B60",
        rail: "#CDC5B3", // neutral bars / dividers
        blush: "#E7C3B8", // soft fill
      },
      fontFamily: {
        sans: avenirNext,
        display: avenirNext,
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      transitionTimingFunction: {
        house: "cubic-bezier(0.16, 1, 0.3, 1)",
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [],
};

export default config;
