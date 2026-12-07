import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      screens: {
        // small-phone breakpoint, so 3-up number rows can collapse to 1-up
        // on the narrowest screens without cramping long currency figures.
        xs: "420px",
      },
      colors: {
        // Bright editorial palette (warm paper + charcoal + brick-red), from the
        // reference infographics. `ink` = text/dark, `paper` = warm page ground.
        ink: "#2b2b2b",
        paper: "#ecebe4",
        accent: "#c0392b", // brick red — the one punch colour
        muted: "#6f6d66",
        rail: "#c7c6c2", // grey neutral bars / dividers
        blush: "#e8b9bc", // soft fill
      },
      fontFamily: {
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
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
