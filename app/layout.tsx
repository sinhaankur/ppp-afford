import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Moving abroad? — PPP relocation affordability calculator",
  description:
    "Thinking of moving to another country? Enter what you earn and where you'd go. We carry your salary across by purchasing power (PPP), run the real 28/36 lender math, and tell you whether settling down there is tighter or easier than at home.",
  openGraph: {
    title: "If I move there, can I still afford a home?",
    description:
      "Your salary + a destination → the home you could buy, PPP-adjusted, with a plain verdict on whether settling down is tighter or easier than home. Live World Bank data.",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${mono.variable}`}>
      <body className="font-sans bg-wash min-h-screen antialiased">{children}</body>
    </html>
  );
}
