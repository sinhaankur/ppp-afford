import { NextRequest, NextResponse } from "next/server";
import { fetchLiveData } from "@/lib/live-data";

// GET /api/live?code=CA → live country data (rates, CPI, population, migration, jobs).
// Server-side so the upstream calls are cached and CORS-free for the client.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.json({ error: "missing country code" }, { status: 400 });
  }
  const data = await fetchLiveData(code.toUpperCase());
  return NextResponse.json(data, {
    headers: { "Cache-Control": "public, s-maxage=43200, stale-while-revalidate=43200" },
  });
}
