import { NextRequest, NextResponse } from "next/server";
import { fetchPpp } from "@/lib/ppp";

// GET /api/ppp?code=IN  → { code, factor, year, live }
// Server-side so the World Bank call is cached and CORS-free for the client.
export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  if (!code) {
    return NextResponse.json({ error: "missing country code" }, { status: 400 });
  }
  const result = await fetchPpp(code.toUpperCase());
  return NextResponse.json(result, {
    headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=43200" },
  });
}
