import type { Metadata, Viewport } from "next";
import { Figtree, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Avenir Next is a licensed system face, so the stack (see tailwind.config.ts)
// asks for it first and only ships a webfont for the devices that lack it:
// Figtree is the closest free match, same geometric-humanist skeleton, flat
// terminals, single-storey g.
const avenirFallback = Figtree({
  subsets: ["latin"],
  variable: "--font-avenir-fallback",
  display: "swap",
});
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "If I move there, can I still afford a home? — The Housing Game",
  description:
    "Put in what you earn and where you're headed. The game converts your salary at live World Bank purchasing-power parity, prices a home and a rent where you land, and tells you whether settling down there is easier or tighter than at home.",
  openGraph: {
    title: "If I move there, can I still afford a home?",
    description:
      "Your salary, converted at purchasing-power parity. A home you could actually buy, a rent you could actually afford, and every dollar's destination — live World Bank data, real lender math.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#123B2F",
  colorScheme: "light",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${avenirFallback.variable} ${mono.variable} bg-felt`}>
      <body className="table-felt min-h-screen bg-felt font-sans text-ink antialiased">
        {children}
      </body>
    </html>
  );
}
