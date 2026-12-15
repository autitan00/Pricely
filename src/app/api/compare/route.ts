import { NextResponse, type NextRequest } from "next/server";

import { getComparison, normalizeQuery } from "@/lib/live-prices";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GET /api/compare?q=<search_query>
 *
 * Returns cached (6h) or live UAE Google Shopping offers, or a sample-data
 * fallback with `isFallback: true` so the UI never breaks.
 */
export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams.get("q") ?? "";
  const normalized = normalizeQuery(query);

  if (!normalized) {
    return NextResponse.json(
      {
        error: "Missing search query. Use /api/compare?q=iPhone%2016%20128GB",
      },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const result = await getComparison(query);
    return NextResponse.json(result, {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("[api/compare] unexpected error", error);
    const fallback = await getComparison("");
    return NextResponse.json(
      {
        ...fallback,
        query,
        queryNormalized: normalized,
        isFallback: true,
        source: "fallback" as const,
        message:
          "The live price engine hit an unexpected error. Showing sample data instead.",
      },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  }
}
