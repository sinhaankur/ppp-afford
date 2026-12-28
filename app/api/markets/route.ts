import { NextRequest, NextResponse } from "next/server";
import { fetchMarkets } from "@/lib/markets";

// GET /api/markets?home=CA&dest=PT → open World Bank indicators for both countries.
// One cached, CORS-free hop so the browser never talks to worldbank.org directly.
export async function GET(req: NextRequest) {
  const home = req.nextUrl.searchParams.get("home");
  const dest = req.nextUrl.searchParams.get("dest");
  if (!home || !dest) {
    return NextResponse.json({ error: "missing home or dest" }, { status: 400 });
  }
  const data = await fetchMarkets(home.toUpperCase(), dest.toUpperCase());
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800" },
  });
}
