import { NextResponse, type NextRequest } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * POST /api/track-click
 *
 * Optional click beacon fired by "Go to store" buttons. It never redirects and
 * never stores raw destination URLs; it only records which retailer/product
 * button was clicked for aggregate reporting. Failures are non-blocking.
 */
export async function POST(request: NextRequest) {
  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const body = payload as Record<string, unknown>;
  const trim = (value: unknown, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";

  const retailer = trim(body.retailer ?? body.store, 120);
  const productSlug = trim(body.productSlug ?? body.slug, 160);
  const linkType = trim(body.linkType, 32);

  if (!retailer && !productSlug) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // Keep a lightweight aggregate log without recording user identifiers.
  console.info(
    `[track-click] retailer=${retailer || "unknown"} product=${productSlug || "unknown"} type=${linkType || "unknown"}`,
  );

  return new NextResponse(null, { status: 204 });
}
