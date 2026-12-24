import assert from "node:assert/strict";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  computePriceChange,
  parseImmersiveProduct,
  refreshStaleProducts,
  selectClosestShoppingResult,
} from "@/lib/live-prices";

/* -------------------------------------------------------------------------- */
/*  test (a) — two-step exact product mapping                                 */
/* -------------------------------------------------------------------------- */

function testImmersiveMapping() {
  const payload = {
    product_results: {
      title: "Apple iPhone 16 128GB",
      image: "https://cdn.example.com/iphone.jpg",
      stores: [
        {
          name: "Amazon.ae",
          link: "https://www.amazon.ae/dp/B0CHX1W1XY",
          price: "AED 3,299.00",
          extracted_price: 3299,
          shipping: "FREE delivery",
          shipping_extracted: 0,
          extracted_total: 3299,
        },
        {
          name: "Noon",
          link: "https://www.noon.com/uae-en/iphone-16/p/ABC/",
          price: "AED 3,199.00",
          extracted_price: 3199,
          shipping: "AED 12.00 delivery",
          shipping_extracted: 12,
          extracted_total: 3211,
        },
      ],
    },
  };

  const parsed = parseImmersiveProduct(payload, "iphone 16 128gb");
  assert.equal(parsed.offers.length, 2, "both stores mapped");

  const [cheapest, second] = parsed.offers;
  assert.equal(cheapest.retailerName, "Noon");
  assert.equal(cheapest.productUrl, "https://www.noon.com/uae-en/iphone-16/p/ABC/");
  assert.equal(cheapest.basePriceAed, 3199);
  assert.equal(cheapest.shippingAed, 12);
  assert.equal(cheapest.totalPriceAed, 3211);
  assert.equal(cheapest.linkType, "direct_product");

  // Each store keeps its own link/price (no cross-store bleed).
  assert.equal(second.retailerName, "Amazon.ae");
  assert.equal(second.productUrl, "https://www.amazon.ae/dp/B0CHX1W1XY");
  assert.equal(second.totalPriceAed, 3299);
  assert.equal(second.linkType, "direct_product");

  // Shipping text fallback + Google redirect rejection.
  const filtered = parseImmersiveProduct(
    {
      product_results: {
        title: "Test",
        stores: [
          {
            name: "Sharaf DG",
            link: "https://www.sharafdg.com/product/123",
            extracted_price: 500,
            shipping: "AED 25.00 shipping",
          },
          {
            name: "Google Shopping",
            link: "https://www.google.com/shopping/product/123",
            extracted_price: 100,
          },
        ],
      },
    },
    "test",
  );
  assert.equal(filtered.offers.length, 1, "Google redirect link dropped");
  assert.equal(filtered.offers[0].retailerName, "Sharaf DG");
  assert.equal(filtered.offers[0].shippingAed, 25);
  assert.equal(filtered.offers[0].totalPriceAed, 525);

  // Step 1 selection prefers the closest token-bearing result.
  const picked = selectClosestShoppingResult(
    [
      { title: "iPhone 16 Pro Max 1TB", link: "https://www.noon.com/x" },
      {
        title: "Apple iPhone 16 128GB",
        link: "https://www.google.com/shopping/product/redirect",
        immersive_product_page_token: "TOKEN-1",
      },
    ],
    "iphone 16 128gb",
  );
  assert.equal(picked?.token, "TOKEN-1");
  assert.equal(picked?.result.title, "Apple iPhone 16 128GB");

  console.log("  ✓ (a) immersive mapping keeps same-store link + direct_product");
}

/* -------------------------------------------------------------------------- */
/*  test (b) — price-change detection persists history + updates offers       */
/* -------------------------------------------------------------------------- */

interface StubState {
  staleProducts: Record<string, unknown>[];
  upsertedProduct: Record<string, unknown> | null;
  previousHistory: Record<string, unknown> | null;
  offersInserted: Record<string, unknown>[];
  historyInserted: Record<string, unknown>[];
  offersDeleted: boolean;
}

function createSupabaseStub(state: StubState): SupabaseClient {
  type Op = { name: string; args: unknown[] };

  function resolve(
    table: string,
    ops: Op[],
    terminal?: "single" | "maybeSingle",
  ) {
    const has = (name: string) => ops.some((op) => op.name === name);
    const lastOf = (name: string) =>
      [...ops].reverse().find((op) => op.name === name);
    const lastInsert = lastOf("insert");
    const lastUpsert = lastOf("upsert");

    if (table === "products" && lastUpsert) {
      const payload = lastUpsert.args[0] as Record<string, unknown>;
      state.upsertedProduct = {
        id: "prod-1",
        created_at: new Date().toISOString(),
        ...payload,
      };
      return {
        data: terminal ? state.upsertedProduct : [state.upsertedProduct],
        error: null,
      };
    }
    if (table === "products") {
      return { data: state.staleProducts, error: null };
    }
    if (table === "price_history" && has("insert")) {
      state.historyInserted.push(
        lastInsert!.args[0] as Record<string, unknown>,
      );
      return { data: null, error: null };
    }
    if (table === "price_history") {
      if (terminal === "maybeSingle") {
        return { data: state.previousHistory, error: null };
      }
      return { data: [...state.historyInserted].reverse(), error: null };
    }
    if (table === "offers" && has("delete")) {
      state.offersDeleted = true;
      return { data: null, error: null };
    }
    if (table === "offers" && has("insert")) {
      const rows = lastInsert!.args[0] as Record<string, unknown>[];
      const withIds = rows.map((row, index) => ({
        id: `offer-${index}`,
        ...row,
      }));
      state.offersInserted.push(...withIds);
      return { data: withIds, error: null };
    }
    return { data: null, error: null };
  }

  const supabase = {
    from(table: string) {
      const ops: Op[] = [];
      const builder: Record<string, unknown> = {
        select(...args: unknown[]) {
          ops.push({ name: "select", args });
          return builder;
        },
        insert(...args: unknown[]) {
          ops.push({ name: "insert", args });
          return builder;
        },
        upsert(...args: unknown[]) {
          ops.push({ name: "upsert", args });
          return builder;
        },
        delete(...args: unknown[]) {
          ops.push({ name: "delete", args });
          return builder;
        },
        update(...args: unknown[]) {
          ops.push({ name: "update", args });
          return builder;
        },
        eq(...args: unknown[]) {
          ops.push({ name: "eq", args });
          return builder;
        },
        lt(...args: unknown[]) {
          ops.push({ name: "lt", args });
          return builder;
        },
        order(...args: unknown[]) {
          ops.push({ name: "order", args });
          return builder;
        },
        limit(...args: unknown[]) {
          ops.push({ name: "limit", args });
          return builder;
        },
        single() {
          return Promise.resolve(resolve(table, ops, "single"));
        },
        maybeSingle() {
          return Promise.resolve(resolve(table, ops, "maybeSingle"));
        },
        then(
          onFulfilled?: (value: unknown) => unknown,
          onRejected?: (reason: unknown) => unknown,
        ) {
          return Promise.resolve(resolve(table, ops)).then(
            onFulfilled,
            onRejected,
          );
        },
      };
      return builder;
    },
  };

  return supabase as unknown as SupabaseClient;
}

async function testPriceChangeRefresh() {
  const originalFetch = globalThis.fetch;
  const originalApiKey = process.env.SERPAPI_API_KEY;
  process.env.SERPAPI_API_KEY = "test-key";

  const shoppingPayload = {
    shopping_results: [
      {
        title: "Apple iPhone 16 128GB",
        link: "https://www.google.com/shopping/product/redirect",
        immersive_product_page_token: "TOKEN-IPHONE",
      },
    ],
  };
  const immersivePayload = {
    product_results: {
      title: "Apple iPhone 16 128GB",
      stores: [
        {
          name: "Amazon.ae",
          link: "https://www.amazon.ae/dp/B0CHX1W1XY",
          extracted_price: 3299,
          shipping: "Free delivery",
          shipping_extracted: 0,
          extracted_total: 3299,
        },
        {
          name: "Noon",
          link: "https://www.noon.com/uae-en/iphone-16/p/ABC/",
          extracted_price: 3199,
          shipping: "AED 12.00",
          shipping_extracted: 12,
          extracted_total: 3211,
        },
      ],
    },
  };

  const enginesSeen: string[] = [];
  globalThis.fetch = (async (input: RequestInfo | URL) => {
    const url = new URL(typeof input === "string" ? input : input.toString());
    const engine = url.searchParams.get("engine") ?? "";
    enginesSeen.push(engine);
    const payload =
      engine === "google_shopping" ? shoppingPayload : immersivePayload;
    return {
      ok: true,
      status: 200,
      json: async () => payload,
    } as Response;
  }) as typeof fetch;

  try {
    const state: StubState = {
      staleProducts: [
        {
          id: "prod-1",
          slug: "iphone-16-128gb",
          query_normalized: "iphone 16 128gb",
          title: "Apple iPhone 16 128GB",
          image_url: null,
          category: "phones",
          last_fetched_at: "2020-01-01T00:00:00.000Z",
        },
      ],
      upsertedProduct: null,
      previousHistory: {
        lowest_total_aed: 3399,
        lowest_retailer: "Amazon.ae",
        offer_count: 2,
        recorded_at: "2026-12-23T06:00:00.000Z",
      },
      offersInserted: [],
      historyInserted: [],
      offersDeleted: false,
    };

    const summary = await refreshStaleProducts(createSupabaseStub(state), 2);

    assert.deepEqual(
      enginesSeen,
      ["google_shopping", "google_immersive_product"],
      "two-step pipeline called in order",
    );
    assert.equal(summary.refreshed, 1);
    assert.equal(summary.failed, 0);
    assert.equal(summary.unchanged, 0);

    assert.equal(state.offersDeleted, true, "old offers replaced");
    assert.equal(state.offersInserted.length, 2, "new offers inserted");
    assert.ok(
      state.offersInserted.every((o) => o.link_type === "direct_product"),
      "offers persisted as direct_product",
    );
    assert.ok(
      state.offersInserted.every(
        (o) => typeof o.product_url === "string" && !o.product_url.includes("google."),
      ),
      "no Google portal URL persisted",
    );

    assert.equal(state.historyInserted.length, 1, "price_history row inserted");
    assert.equal(state.historyInserted[0].product_id, "prod-1");
    assert.equal(state.historyInserted[0].lowest_total_aed, 3211);
    assert.equal(state.historyInserted[0].lowest_retailer, "Noon");
    assert.equal(state.historyInserted[0].offer_count, 2);

    assert.equal(summary.changes.length, 1, "price drop reported");
    assert.equal(summary.changes[0].previousLowestAed, 3399);
    assert.equal(summary.changes[0].currentLowestAed, 3211);
    assert.equal(summary.changes[0].deltaAed, -188);
    assert.equal(summary.changes[0].direction, "dropped");
    assert.equal(summary.changes[0].retailer, "Noon");

    const change = computePriceChange([
      {
        recordedAt: "2026-12-24T06:00:00.000Z",
        lowestTotalAed: 3399,
        lowestRetailer: "Amazon.ae",
        offerCount: 2,
      },
      {
        recordedAt: "2026-12-25T06:00:00.000Z",
        lowestTotalAed: 3211,
        lowestRetailer: "Noon",
        offerCount: 2,
      },
    ]);
    assert.equal(change?.deltaAed, -188);
    assert.equal(change?.direction, "dropped");

    console.log("  ✓ (b) price change inserts price_history + updates offers");
  } finally {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) {
      delete process.env.SERPAPI_API_KEY;
    } else {
      process.env.SERPAPI_API_KEY = originalApiKey;
    }
  }
}

/* -------------------------------------------------------------------------- */
/*  test (c) — cron route auth + missing API key skip                         */
/* -------------------------------------------------------------------------- */

async function testCronRoute() {
  const originalSecret = process.env.CRON_SECRET;
  const originalApiKey = process.env.SERPAPI_API_KEY;
  process.env.CRON_SECRET = "test-cron-secret";

  try {
    const { GET } = await import("@/app/api/cron/refresh-prices/route");

    const noHeader = await GET(
      new Request("http://localhost/api/cron/refresh-prices"),
    );
    assert.equal(noHeader.status, 401, "missing bearer token rejected");

    const wrongHeader = await GET(
      new Request("http://localhost/api/cron/refresh-prices", {
        headers: { authorization: "Bearer nope" },
      }),
    );
    assert.equal(wrongHeader.status, 401, "wrong bearer token rejected");

    delete process.env.SERPAPI_API_KEY;
    const skipped = await GET(
      new Request("http://localhost/api/cron/refresh-prices", {
        headers: { authorization: "Bearer test-cron-secret" },
      }),
    );
    assert.equal(skipped.status, 200, "authorized without API key returns 200");
    const body = (await skipped.json()) as {
      refreshed: number;
      skipped?: string;
    };
    assert.equal(body.refreshed, 0);
    assert.ok(
      body.skipped?.includes("SERPAPI_API_KEY"),
      "returns skip reason when no API key",
    );

    console.log("  ✓ (c) cron rejects unauthorized + skips without API key");
  } finally {
    if (originalSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = originalSecret;
    }
    if (originalApiKey === undefined) {
      delete process.env.SERPAPI_API_KEY;
    } else {
      process.env.SERPAPI_API_KEY = originalApiKey;
    }
  }
}

async function main() {
  console.log("price pipeline tests");
  testImmersiveMapping();
  await testPriceChangeRefresh();
  await testCronRoute();
  console.log("all passed");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
