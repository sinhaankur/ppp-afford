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
        ink: "#0d0f14",
        paper: "#f7f5f0",
        accent: "#3ECF8E",
        muted: "#8a8f9a",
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
