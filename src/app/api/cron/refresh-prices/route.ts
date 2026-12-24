import { refreshStaleProducts, type RefreshSummary } from "@/lib/live-prices";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const EMPTY_SUMMARY: RefreshSummary = {
  refreshed: 0,
  unchanged: 0,
  failed: 0,
  changes: [],
};

function unauthorized(message: string) {
  return Response.json(
    { error: message },
    { status: 401, headers: { "Cache-Control": "no-store" } },
  );
}

function isAuthorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (secret) {
    return request.headers.get("authorization") === `Bearer ${secret}`;
  }
  // Fail closed in production when no cron secret has been configured.
  return process.env.NODE_ENV !== "production";
}

/**
 * GET /api/cron/refresh-prices
 *
 * Secured scheduled price sync. Re-fetches the oldest stale tracked products
 * (default 2, max 3) through the two-step exact-product pipeline, replaces
 * their offers, records a price_history snapshot and reports real changes.
 *
 * Auth: `Authorization: Bearer $CRON_SECRET`.
 * Query: `?limit=2` (1–3).
 */
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return unauthorized("Invalid or missing cron authorization.");
  }

  const url = new URL(request.url);
  const rawLimit = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(rawLimit) ? rawLimit : 2;

  if (!process.env.SERPAPI_API_KEY) {
    return Response.json(
      {
        ...EMPTY_SUMMARY,
        skipped: "SERPAPI_API_KEY is not configured; nothing to refresh.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const supabase = getSupabaseServerClient();
  if (!supabase) {
    return Response.json(
      {
        ...EMPTY_SUMMARY,
        skipped:
          "Supabase is not configured; price history cannot be stored.",
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const summary = await refreshStaleProducts(supabase, limit);
    return Response.json(
      {
        ...summary,
        cacheTtlHours: PRICE_CACHE_TTL_HOURS,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[cron/refresh-prices] failed", error);
    return Response.json(
      {
        ...EMPTY_SUMMARY,
        failed: 1,
        error:
          error instanceof Error
            ? error.message
            : "Unexpected error while refreshing prices.",
      },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }
}
