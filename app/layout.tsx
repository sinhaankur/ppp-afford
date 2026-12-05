import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const mono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-mono", display: "swap" });

export const metadata: Metadata = {
  title: "Can I afford to live there? — PPP housing & rent calculator",
  description:
    "Enter your salary and country. See the home you could buy and the rent you could comfortably afford — adjusted for purchasing power (PPP) so the numbers mean the same everywhere.",
  openGraph: {
    title: "Can I afford to live there?",
    description:
      "Salary + country → affordable home and comfortable rent, PPP-adjusted. Live World Bank data.",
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
