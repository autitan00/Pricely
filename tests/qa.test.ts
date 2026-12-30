import assert from "node:assert/strict";
import { mock, test } from "bun:test";

import {
  activeAffiliatePrograms,
  buildRetailerSearchUrl,
  isValidHttpUrl,
  normalizeHttpUrl,
  wrapAffiliateUrl,
} from "@/lib/affiliates/wrapLink";
import { resolveOfferDestination, resolveStoreWebsite } from "@/lib/offer-links";
import { productViews } from "@/lib/mock-data";
import {
  isUsableProductImageUrl,
  selectProductImages,
} from "@/lib/product-images";
import { parseSearchInput, resolveSearchQuery } from "@/lib/product-url";
import { SERPAPI_MAX_STORE_PAGES } from "@/lib/price-config";
import { resolveSiteUrl } from "@/lib/site-config";

/* -------------------------------------------------------------------------- */
/*  env helper                                                                */
/* -------------------------------------------------------------------------- */

async function withEnv<T>(
  vars: Record<string, string | undefined>,
  fn: () => Promise<T> | T,
): Promise<T> {
  const saved: Record<string, string | undefined> = {};
  for (const [key, value] of Object.entries(vars)) {
    saved[key] = process.env[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
  try {
    return await fn();
  } finally {
    for (const [key, value] of Object.entries(saved)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

const AFFILIATE_ENV_KEYS = [
  "AMAZON_AE_TAG",
  "AFFILIATE_NOON_TEMPLATE",
  "AFFILIATE_JUMBO_TEMPLATE",
  "AFFILIATE_SHARAFDG_TEMPLATE",
  "AFFILIATE_CARREFOUR_TEMPLATE",
  "AFFILIATE_MICROLESS_TEMPLATE",
  "AFFILIATE_DOMAIN_TEMPLATES_JSON",
  "SOVRN_COMMERCE_KEY",
  "SKIMLINKS_ID",
  "AFFILIATE_EXCLUDED_DOMAINS",
] as const;

function clearAffiliateEnv(): Record<string, undefined> {
  return Object.fromEntries(
    AFFILIATE_ENV_KEYS.map((key) => [key, undefined]),
  ) as Record<string, undefined>;
}

/* -------------------------------------------------------------------------- */
/*  mock the server-only Supabase client so pipeline cache paths are testable */
/* -------------------------------------------------------------------------- */

let currentClient: unknown = null;

mock.module("@/lib/supabase/server", () => ({
  getSupabaseServerClient: () => currentClient,
  isSupabaseServerConfigured: () => Boolean(currentClient),
}));

const live = await import("@/lib/live-prices");
const cronRoute = await import("@/app/api/cron/refresh-prices/route");

/* -------------------------------------------------------------------------- */
/*  stateful fake Supabase for cache read/write verification                  */
/* -------------------------------------------------------------------------- */

interface FakeFailureFlags {
  productUpsert?: boolean;
  offersInsert?: boolean;
  historyInsert?: boolean;
}

interface FakeDb {
  products: Record<string, unknown>[];
  offers: Record<string, unknown>[];
  history: Record<string, unknown>[];
  sequence: number;
  upsertCalls: { payload: Record<string, unknown>; options: unknown }[];
  historyInserts: Record<string, unknown>[];
  staleLimitCalls: number[];
  failures: FakeFailureFlags;
}

function createFakeDb(seed?: Partial<FakeDb>): FakeDb {
  return {
    products: [],
    offers: [],
    history: [],
    sequence: 0,
    upsertCalls: [],
    historyInserts: [],
    staleLimitCalls: [],
    failures: {},
    ...seed,
  };
}

function createFakeSupabase(db: FakeDb) {
  type Op = { name: string; args: unknown[] };

  function resolve(table: string, ops: Op[], terminal?: "single" | "maybeSingle") {
    const has = (name: string) => ops.some((op) => op.name === name);
    const last = (name: string) =>
      [...ops].reverse().find((op) => op.name === name);
    const eqArgs = last("eq")?.args as [string, unknown] | undefined;
    const limitArg = last("limit")?.args?.[0] as number | undefined;

    if (table === "products") {
      if (has("upsert")) {
        const upsert = last("upsert")!;
        const payload = upsert.args[0] as Record<string, unknown>;
        db.upsertCalls.push({ payload, options: upsert.args[1] });
        if (db.failures.productUpsert) {
          return { data: null, error: { message: "product upsert failed" } };
        }
        const existing = db.products.find(
          (row) => row.query_normalized === payload.query_normalized,
        );
        const row = existing
          ? { ...existing, ...payload }
          : { id: `prod-${++db.sequence}`, created_at: new Date().toISOString(), ...payload };
        if (existing) {
          const index = db.products.indexOf(existing);
          db.products[index] = row;
        } else {
          db.products.push(row);
        }
        return {
          data: terminal ? row : [row],
          error: null,
        };
      }
      if (has("lt")) {
        db.staleLimitCalls.push(limitArg ?? 1000);
        const cutoff = String(last("lt")!.args[1] ?? "");
        const stale = db.products
          .filter((row) => String(row.last_fetched_at ?? "") < cutoff)
          .sort((a, b) =>
            String(a.last_fetched_at ?? "").localeCompare(
              String(b.last_fetched_at ?? ""),
            ),
          )
          .slice(0, limitArg ?? 1000);
        return { data: stale, error: null };
      }
      if (terminal === "maybeSingle") {
        const query = eqArgs?.[1];
        const row =
          db.products.find((item) => item.query_normalized === query) ?? null;
        return { data: row, error: null };
      }
      return { data: db.products, error: null };
    }

    if (table === "offers") {
      if (has("insert")) {
        if (db.failures.offersInsert) {
          return { data: null, error: { message: "offers insert failed" } };
        }
        const payload = last("insert")!.args[0] as Record<string, unknown>[];
        const rows = payload.map((row) => ({
          id: `offer-${++db.sequence}`,
          ...row,
        }));
        db.offers.push(...rows);
        return { data: rows, error: null };
      }
      if (has("delete")) {
        const productId = eqArgs?.[1];
        db.offers = db.offers.filter((row) => row.product_id !== productId);
        return { data: null, error: null };
      }
      const productId = eqArgs?.[1];
      const rows = db.offers
        .filter((row) => row.product_id === productId)
        .sort(
          (a, b) =>
            Number(a.total_price_aed ?? 0) - Number(b.total_price_aed ?? 0),
        );
      return { data: rows, error: null };
    }

    if (table === "price_history") {
      if (has("insert")) {
        const payload = last("insert")!.args[0] as Record<string, unknown>;
        db.historyInserts.push(payload);
        if (db.failures.historyInsert) {
          return { data: null, error: { message: "price_history unavailable" } };
        }
        db.history.push(payload);
        return { data: null, error: null };
      }
      const productId = eqArgs?.[1];
      const rows = db.history
        .filter((row) => row.product_id === productId)
        .sort((a, b) =>
          String(a.recorded_at ?? "").localeCompare(String(b.recorded_at ?? "")),
        )
        .reverse();
      if (terminal === "maybeSingle") {
        return { data: rows[0] ?? null, error: null };
      }
      return { data: rows.slice(0, limitArg ?? rows.length), error: null };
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

  return supabase;
}

function seedCachedProduct(options?: {
  fresh?: boolean;
  lowestHistory?: number;
  productId?: string;
}) {
  const fresh = options?.fresh ?? true;
  const productId = options?.productId ?? "prod-1";
  const lastFetched = fresh
    ? new Date().toISOString()
    : "2020-01-01T00:00:00.000Z";
  return {
    products: [
      {
        id: productId,
        slug: "apple-iphone-16-128gb",
        query_normalized: "apple iphone 16 128gb",
        title: "Apple iPhone 16 128GB",
        image_url: null,
        category: "Smartphones",
        last_fetched_at: lastFetched,
        created_at: "2026-01-01T00:00:00.000Z",
        updated_at: lastFetched,
      },
    ],
    offers: [
      {
        id: "offer-old-1",
        product_id: productId,
        retailer_name: "Amazon.ae",
        base_price_aed: 3299,
        shipping_aed: 0,
        total_price_aed: 3299,
        condition: "New",
        warranty_type: "Check Retailer",
        in_stock: true,
        product_url: "https://www.amazon.ae/dp/B0CHX1W1XY",
        trustpilot_search_url: "",
        link_type: "direct_product",
        fetched_at: lastFetched,
      },
    ],
    history: [
      {
        product_id: productId,
        lowest_total_aed: options?.lowestHistory ?? 3399,
        lowest_retailer: "Amazon.ae",
        offer_count: 1,
        recorded_at: "2026-12-20T06:00:00.000Z",
      },
    ],
  };
}

/* -------------------------------------------------------------------------- */
/*  1. URL / search input parser                                              */
/* -------------------------------------------------------------------------- */

test("product-url preserves SKUs and extracts readable names from UAE retailer links", () => {
  for (const sku of ["RTX 4070 12GB", "i5-14600K", "SN850X 2TB"]) {
    const parsed = parseSearchInput(`  ${sku}  `);
    assert.equal(parsed.kind, "query");
    assert.equal(parsed.query, sku);
    assert.equal(parsed.raw, sku);
    assert.equal(resolveSearchQuery(sku), sku);
  }
  assert.equal(parseSearchInput("   ").query, "");

  const urls: [string, string, string][] = [
    [
      "https://www.amazon.ae/Apple-iPhone-16-128GB-Black/dp/B0CHX1W1XY/ref=sr_1_1?th=1&psc=1",
      "amazon.ae",
      "Apple iPhone 16 128GB Black",
    ],
    [
      "https://www.noon.com/uae-en/apple-iphone-16-128gb-black/N12345678A/p/?utm_source=x",
      "noon.com",
      "apple iphone 16 128gb black",
    ],
    [
      "https://www.sharafdg.com/product/apple-iphone-16-128gb/",
      "sharafdg.com",
      "apple iphone 16 128gb",
    ],
    [
      "https://www.jumbo.ae/apple-iphone-16-128gb/p/12345",
      "jumbo.ae",
      "apple iphone 16 128gb",
    ],
    [
      "https://www.carrefouruae.com/mafuae/en/apple-iphone-16-128gb/p/123",
      "carrefouruae.com",
      "apple iphone 16 128gb",
    ],
    [
      "https://uae.microless.com/product/apple-iphone-16-128gb/",
      "uae.microless.com",
      "apple iphone 16 128gb",
    ],
    [
      "www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC",
      "noon.com",
      "apple iphone 16 128gb",
    ],
  ];

  for (const [input, host, expected] of urls) {
    const parsed = parseSearchInput(input);
    assert.equal(parsed.kind, "url", input);
    assert.equal(parsed.host, host, input);
    assert.equal(parsed.query, expected, input);
    assert.equal(parsed.needsModel, undefined, input);
    assert.equal(resolveSearchQuery(input), expected, input);
  }
});

test("product-url flags ASIN-only, search pages and shorteners as needsModel", () => {
  const opaque = [
    "https://www.amazon.ae/dp/B0CHX1W1XY?tag=x&utm_source=foo",
    "https://www.amazon.ae/s?k=iphone+16",
    "https://www.noon.com/uae-en/search?q=iphone",
  ];
  for (const input of opaque) {
    const parsed = parseSearchInput(input);
    assert.equal(parsed.kind, "url", input);
    assert.equal(parsed.needsModel, true, input);
    assert.equal(parsed.query, "", input);
    assert.ok(parsed.message && parsed.message.length > 0, input);
    assert.equal(resolveSearchQuery(input), "", input);
  }

  const shortLink = parseSearchInput("https://amzn.to/4abcXYZ");
  assert.equal(shortLink.kind, "url");
  assert.equal(shortLink.host, "amzn.to");
  assert.equal(shortLink.needsModel, true);
  assert.ok(shortLink.message?.toLowerCase().includes("short link"));
});

test("product-url rejects non-web schemes instead of treating them as queries", () => {
  for (const input of [
    "javascript:alert(1)",
    "JavaScript://evil.example/%0aalert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "mailto:someone@example.com",
    "file:///etc/passwd",
  ]) {
    const parsed = parseSearchInput(input);
    assert.equal(parsed.kind, "url", input);
    assert.equal(parsed.needsModel, true, input);
    assert.equal(parsed.query, "", input);
    assert.ok(parsed.message?.includes("Enter the model name"), input);
  }
});

/* -------------------------------------------------------------------------- */
/*  2. affiliate wrapping + destination resolution                            */
/* -------------------------------------------------------------------------- */

test("product-url reads readable names from any UAE store, including non-electronics", () => {
  const cases: [string, string, string][] = [
    [
      "https://www.sephora.ae/en/dior-sauvage-eau-de-parfum-100ml/p/123456.html",
      "sephora.ae",
      "dior sauvage eau de parfum 100ml",
    ],
    [
      "https://www.namshi.com/uae-en/buy-nike-air-zoom-pegasus-41-running-shoes-size-42-p-123456/",
      "namshi.com",
      "nike air zoom pegasus 41 running shoes size 42",
    ],
    [
      "https://www.ounass.ae/en/dior-sauvage-eau-de-parfum-100ml/p/123456",
      "ounass.ae",
      "dior sauvage eau de parfum 100ml",
    ],
    [
      "https://www.mumzworld.com/en/pampers-baby-dry-pants-size-4-pack-of-3/p/123456",
      "mumzworld.com",
      "pampers baby dry pants size 4 pack of 3",
    ],
    [
      "https://www.ikea.com/ae/en/p/malm-bed-frame-white-12345678/",
      "ikea.com",
      "malm bed frame white",
    ],
    [
      "https://ae.iherb.com/pr/now-foods-gold-standard-whey-1kg/12345",
      "ae.iherb.com",
      "now foods gold standard whey 1kg",
    ],
    [
      "https://www.homecentre.com/ae/en/home-decor/malm-bed-frame-white-12345678/",
      "homecentre.com",
      "malm bed frame white",
    ],
    [
      "https://www.someuae.com/shop/york-fitness-dumbbell-set-20kg",
      "someuae.com",
      "york fitness dumbbell set 20kg",
    ],
  ];

  for (const [input, host, expected] of cases) {
    const parsed = parseSearchInput(input);
    assert.equal(parsed.kind, "url", input);
    assert.equal(parsed.host, host, input);
    assert.equal(parsed.query, expected, input);
    assert.equal(parsed.needsModel, undefined, input);
    assert.equal(resolveSearchQuery(input), expected, input);
  }
});

test("affiliate wrapper leaves URLs untouched when env is unset", async () => {
  await withEnv(clearAffiliateEnv(), () => {
    const amazon = "https://www.amazon.ae/dp/B0CHX1W1XY";
    const noon =
      "https://www.noon.com/uae-en/apple-iphone-16-128gb-black/N123/p/?color=black";
    assert.equal(wrapAffiliateUrl(amazon, "Amazon.ae"), amazon);
    assert.equal(wrapAffiliateUrl(noon, "Noon"), noon);
    assert.equal(wrapAffiliateUrl("", "Noon"), "");
    assert.equal(wrapAffiliateUrl("javascript:alert(1)", "Amazon.ae"), "");
    assert.equal(
      activeAffiliatePrograms().length,
      0,
      "no programs configured",
    );
  });
});

test("Amazon.ae tag wraps ASIN and search URLs safely and only on amazon.ae", async () => {
  await withEnv({ ...clearAffiliateEnv(), AMAZON_AE_TAG: "dummy-21" }, () => {
    assert.equal(
      wrapAffiliateUrl(
        "https://www.amazon.ae/dp/B0CHX1W1XY?ref=sr_1_1",
        "Amazon.ae",
      ),
      "https://www.amazon.ae/dp/B0CHX1W1XY/ref=nosim?tag=dummy-21",
    );
    assert.equal(
      wrapAffiliateUrl("https://www.amazon.ae/s?k=iphone+16", "Amazon.ae"),
      "https://www.amazon.ae/s?k=iphone+16&tag=dummy-21",
    );
    assert.equal(
      wrapAffiliateUrl("https://www.amazon.ae/s?k=x&tag=oldtag", "Amazon.ae"),
      "https://www.amazon.ae/s?k=x&tag=dummy-21",
    );
    assert.equal(
      wrapAffiliateUrl(
        "https://www.noon.com/uae-en/x/p/ABC/",
        "Amazon.ae",
      ),
      "https://www.noon.com/uae-en/x/p/ABC/",
      "non-amazon host untouched",
    );
    assert.equal(
      wrapAffiliateUrl(
        "http://www.amazon.ae/dp/B0CHX1W1XY",
        "Amazon.ae",
      ),
      "https://www.amazon.ae/dp/B0CHX1W1XY/ref=nosim?tag=dummy-21",
      "http is upgraded to https",
    );
  });
});

test("deep-link templates wrap only matching hosts and reject unsafe templates", async () => {
  const noonUrl =
    "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/?color=black";

  await withEnv(
    {
      ...clearAffiliateEnv(),
      AFFILIATE_NOON_TEMPLATE:
        "https://tracker.partner.ae/click?aff=pricely&u={url}",
    },
    () => {
      assert.equal(
        wrapAffiliateUrl(noonUrl, "Noon"),
        `https://tracker.partner.ae/click?aff=pricely&u=${encodeURIComponent(noonUrl)}`,
      );
      assert.equal(
        wrapAffiliateUrl("https://www.amazon.ae/dp/B0CHX1W1XY", "Amazon.ae"),
        "https://www.amazon.ae/dp/B0CHX1W1XY",
        "noon template never touches amazon",
      );
    },
  );

  for (const badTemplate of [
    "http://tracker.partner.ae/click?u={url}",
    "https://tracker.partner.ae/click?aff=pricely",
    "javascript:alert({url})",
    "data:text/html,{url}",
  ]) {
    await withEnv(
      { ...clearAffiliateEnv(), AFFILIATE_NOON_TEMPLATE: badTemplate },
      () => {
        assert.equal(
          wrapAffiliateUrl(noonUrl, "Noon"),
          noonUrl,
          `rejected template: ${badTemplate}`,
        );
      },
    );
  }
});

test("domain-template JSON wraps any store with exact/longest domain matching", async () => {
  const sephora =
    "https://www.sephora.ae/en/dior-sauvage-eau-de-parfum-100ml/p/123456.html";
  const templates = JSON.stringify({
    "sephora.ae": "https://track.partner.ae/click?aff=one&u={url}",
    "shop.sephora.ae": "https://track.partner.ae/click?aff=two&u={url}",
  });

  await withEnv(
    { ...clearAffiliateEnv(), AFFILIATE_DOMAIN_TEMPLATES_JSON: templates },
    () => {
      assert.equal(
        wrapAffiliateUrl(sephora, "Sephora UAE"),
        `https://track.partner.ae/click?aff=one&u=${encodeURIComponent(sephora)}`,
      );
      const sub = "https://shop.sephora.ae/en/perfume/p/1";
      assert.equal(
        wrapAffiliateUrl(sub, "Sephora"),
        `https://track.partner.ae/click?aff=two&u=${encodeURIComponent(sub)}`,
        "longest matching domain wins",
      );
      assert.equal(
        wrapAffiliateUrl("https://www.sephora.ae.evil.com/p/1", "Sephora"),
        "https://www.sephora.ae.evil.com/p/1",
        "subdomain spoof never matches",
      );
    },
  );

  await withEnv(
    {
      ...clearAffiliateEnv(),
      AFFILIATE_DOMAIN_TEMPLATES_JSON: JSON.stringify({
        "sephora.ae": "javascript:alert({url})",
        "noon.com": "https://tracker.partner.ae/click?u={url}",
      }),
    },
    () => {
      const noon = "https://www.noon.com/uae-en/x/p/ABC/";
      assert.equal(wrapAffiliateUrl(sephora, "Sephora"), sephora);
      assert.equal(
        wrapAffiliateUrl(noon, "Noon"),
        `https://tracker.partner.ae/click?u=${encodeURIComponent(noon)}`,
        "valid entry still works when another is invalid",
      );
    },
  );
});

test("catch-all networks apply only after Amazon and domain templates", async () => {
  const noon = "https://www.noon.com/uae-en/x/p/ABC/";
  const amazon = "https://www.amazon.ae/dp/B0CHX1W1XY";

  await withEnv(
    { ...clearAffiliateEnv(), SOVRN_COMMERCE_KEY: "dummy-key" },
    () => {
      assert.equal(
        wrapAffiliateUrl(noon, "Noon"),
        `https://redirect.viglink.com?key=dummy-key&u=${encodeURIComponent(noon)}`,
      );
    },
  );

  await withEnv(
    {
      ...clearAffiliateEnv(),
      SOVRN_COMMERCE_KEY: "dummy-key",
      SKIMLINKS_ID: "skim-1",
      AMAZON_AE_TAG: "dummy-21",
    },
    () => {
      assert.equal(
        wrapAffiliateUrl(amazon, "Amazon.ae"),
        "https://www.amazon.ae/dp/B0CHX1W1XY/ref=nosim?tag=dummy-21",
        "Amazon tag outranks the catch-all",
      );
      assert.equal(
        wrapAffiliateUrl(noon, "Noon"),
        `https://redirect.viglink.com?key=dummy-key&u=${encodeURIComponent(noon)}`,
        "Sovrn is used before Skimlinks",
      );
    },
  );

  await withEnv(
    { ...clearAffiliateEnv(), SKIMLINKS_ID: "skim-1" },
    () => {
      assert.equal(
        wrapAffiliateUrl(noon, "Noon"),
        `https://go.skimresources.com/?id=skim-1&url=${encodeURIComponent(noon)}`,
      );
    },
  );

  await withEnv(
    {
      ...clearAffiliateEnv(),
      AFFILIATE_NOON_TEMPLATE: "https://track.noon.ae/click?u={url}",
      SOVRN_COMMERCE_KEY: "dummy-key",
    },
    () => {
      assert.equal(
        wrapAffiliateUrl(noon, "Noon"),
        `https://track.noon.ae/click?u=${encodeURIComponent(noon)}`,
        "domain template outranks the catch-all",
      );
    },
  );
});

test("excluded domains are never wrapped and host spoofs are rejected", async () => {
  const noon = "https://www.noon.com/uae-en/x/p/ABC/";
  await withEnv(
    {
      ...clearAffiliateEnv(),
      AFFILIATE_NOON_TEMPLATE: "https://track.noon.ae/click?u={url}",
      SOVRN_COMMERCE_KEY: "dummy-key",
      AFFILIATE_EXCLUDED_DOMAINS: "example.org, noon.com",
    },
    () => {
      assert.equal(wrapAffiliateUrl(noon, "Noon"), noon);
      assert.equal(
        wrapAffiliateUrl("https://noon.com.evil.com/uae-en/x/p/ABC/", "Noon"),
        `https://redirect.viglink.com?key=dummy-key&u=${encodeURIComponent("https://noon.com.evil.com/uae-en/x/p/ABC/")}`,
        "spoof host is not treated as noon.com; catch-all may still apply",
      );
    },
  );
});

test("URL validators reject unsafe or placeholder destinations", () => {
  for (const good of [
    "https://www.amazon.ae/dp/B0CHX1W1XY",
    "https://www.noon.com/uae-en/x/p/ABC/",
    "https://uae.microless.com/product/123",
  ]) {
    assert.equal(isValidHttpUrl(good), true, good);
    assert.equal(normalizeHttpUrl(good), good, good);
  }
  assert.equal(
    normalizeHttpUrl("http://www.noon.com/uae-en/x/p/ABC/"),
    "https://www.noon.com/uae-en/x/p/ABC/",
  );

  for (const bad of [
    "",
    "#",
    "/relative/path",
    "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "http://www.amazon.ae/dp/B0CHX1W1XY",
    "https://example.com/product/1",
    "https://shop.example/product/1",
    "https://foo.invalid/product/1",
    "https://foo.test/product/1",
    "https://localhost/product/1",
    "about:blank",
  ]) {
    assert.equal(isValidHttpUrl(bad), false, bad);
  }
  assert.equal(normalizeHttpUrl(null), null);
  assert.equal(normalizeHttpUrl(undefined), null);
});

test("retailer search URLs are always absolute and encoded", () => {
  const product = "Apple iPhone 16 (128GB) 5G";

  const amazon = buildRetailerSearchUrl("Amazon.ae", product);
  assert.equal(
    amazon.href,
    `https://www.amazon.ae/s?k=${encodeURIComponent(product)}`,
  );
  assert.equal(amazon.via, "retailer");

  const noon = buildRetailerSearchUrl("Noon", product);
  assert.ok(noon.href.startsWith("https://www.noon.com/uae-en/search?q="));

  const sharaf = buildRetailerSearchUrl("Sharaf DG", product);
  assert.ok(sharaf.href.startsWith("https://www.sharafdg.com/catalogsearch/result/?q="));

  const jumbo = buildRetailerSearchUrl("Jumbo", product);
  assert.equal(jumbo.href, "https://www.jumbo.ae/search/Apple%20iPhone%2016%205G");

  const emax = buildRetailerSearchUrl("eMax", product);
  assert.ok(emax.href.startsWith("https://www.emaxme.com/catalogsearch/result/?q="));

  const carrefour = buildRetailerSearchUrl("Carrefour UAE", product);
  assert.ok(carrefour.href.startsWith("https://www.carrefouruae.com/mafuae/en/search?query="));

  const apple = buildRetailerSearchUrl("Apple Store", product);
  assert.ok(apple.href.startsWith("https://www.apple.com/ae/search?search="));

  const microless = buildRetailerSearchUrl("Microless", product);
  assert.ok(microless.href.startsWith("https://www.microless.com/search/?q="));

  const withSite = buildRetailerSearchUrl(
    "TechZone",
    "RTX 4070",
    "https://www.techzone.ae",
  );
  assert.equal(withSite.via, "google");
  assert.ok(withSite.href.startsWith("https://www.google.com/search?tbm=shop&q="));
  assert.ok(decodeURIComponent(withSite.href).includes("site:techzone.ae"));

  const noSite = buildRetailerSearchUrl("Mystery Shop", "RTX 4070");
  assert.equal(noSite.via, "google");
  assert.ok(decodeURIComponent(noSite.href).includes("Mystery Shop UAE"));
});

test("resolveOfferDestination never returns unsafe, empty or relative links", () => {
  const product = productViews[0];
  const sampleOffer = product.offers[0];

  const direct = resolveOfferDestination(
    {
      ...sampleOffer,
      isLive: true,
      isSearchLink: false,
      linkType: "direct_product",
      affiliateUrl: "https://www.amazon.ae/dp/B0CHX1W1XY",
    },
    product.name,
  );
  assert.equal(direct.href, "https://www.amazon.ae/dp/B0CHX1W1XY");
  assert.equal(direct.isSearch, false);
  assert.equal(direct.label, "Go to Product Page");

  for (const unsafe of ["javascript:alert(1)", "#", "/relative", "", null]) {
    const result = resolveOfferDestination(
      {
        ...sampleOffer,
        isLive: true,
        isSearchLink: false,
        linkType: "direct_product",
        affiliateUrl: unsafe as unknown as string,
      },
      product.name,
    );
    assert.equal(result.isSearch, true, `unsafe destination: ${String(unsafe)}`);
    assert.ok(result.href.startsWith("https://"), result.href);
    assert.ok(!result.href.includes("javascript"), result.href);
  }

  const sample = resolveOfferDestination(sampleOffer, product.name);
  assert.equal(sample.isSearch, true);
  assert.ok(sample.href.startsWith("https://"));

  const website = resolveStoreWebsite(sampleOffer.store);
  assert.ok(website.href.startsWith("https://"));
});

/* -------------------------------------------------------------------------- */
/*  3. click beacon route                                                     */
/* -------------------------------------------------------------------------- */

test("track-click validates payloads, never redirects and never returns a URL", async () => {
  const { POST } = await import("@/app/api/track-click/route");

  const badJson = await POST(
    new Request("http://localhost/api/track-click", {
      method: "POST",
      body: "{not-json",
      headers: { "content-type": "application/json" },
    }) as never,
  );
  assert.equal(badJson.status, 400);

  const empty = await POST(
    new Request("http://localhost/api/track-click", {
      method: "POST",
      body: JSON.stringify({ foo: "bar" }),
      headers: { "content-type": "application/json" },
    }) as never,
  );
  assert.equal(empty.status, 400);

  const ok = await POST(
    new Request("http://localhost/api/track-click", {
      method: "POST",
      body: JSON.stringify({
        retailer: "Amazon.ae",
        productSlug: "apple-iphone-16-128gb",
        linkType: "direct_product",
        destination: "https://www.amazon.ae/dp/B0CHX1W1XY",
        email: "someone@example.com",
      }),
      headers: { "content-type": "application/json" },
    }) as never,
  );
  assert.equal(ok.status, 204);
  assert.equal(ok.headers.get("location"), null);
  assert.equal(await ok.text(), "");
});

/* -------------------------------------------------------------------------- */
/*  4. live price pipeline                                                    */
/* -------------------------------------------------------------------------- */

test("mergeLiveOffers dedupes on retailer + normalized URL and keeps lowest total", () => {
  const base = {
    condition: "New" as const,
    linkType: "direct_product" as const,
    trustpilotSearchUrl: "",
  };
  const offers = live.mergeLiveOffers(
    [
      {
        ...base,
        retailerName: "Amazon.ae",
        basePriceAed: 3299,
        shippingAed: 0,
        totalPriceAed: 3299,
        productUrl: "https://www.amazon.ae/dp/B0CHX1W1XY?utm_source=google",
      },
      {
        ...base,
        retailerName: "Noon",
        basePriceAed: 3199,
        shippingAed: 12,
        totalPriceAed: 3211,
        productUrl: "https://www.noon.com/uae-en/iphone-16/p/ABC/",
      },
    ],
    [
      {
        ...base,
        retailerName: "amazon.ae",
        basePriceAed: 3100,
        shippingAed: 0,
        totalPriceAed: 3100,
        productUrl: "https://WWW.AMAZON.AE/dp/B0CHX1W1XY/?tag=x#reviews",
      },
      {
        ...base,
        retailerName: "Jumbo",
        basePriceAed: 3150,
        shippingAed: 0,
        totalPriceAed: 3150,
        productUrl: "https://www.jumbo.ae/apple-iphone-16/p/123",
      },
    ],
  );

  assert.equal(offers.length, 3, "duplicate amazon offer merged");
  assert.equal(offers[0].retailerName, "amazon.ae");
  assert.equal(offers[0].totalPriceAed, 3100, "lowest duplicate kept");
  assert.equal(offers[1].retailerName, "Jumbo");
  assert.equal(offers[2].retailerName, "Noon");
  for (let i = 1; i < offers.length; i += 1) {
    assert.ok(offers[i - 1].totalPriceAed <= offers[i].totalPriceAed);
  }

  assert.equal(
    live.normalizeStoreUrl(
      "https://WWW.Noon.com/uae-en/x/p/ABC/?utm_source=google&sku=1&tag=y#frag",
    ),
    "noon.com/uae-en/x/p/ABC?sku=1",
  );
});

test("rankShoppingResults prefers UAE stores over import marketplaces", () => {
  const ranked = live.rankShoppingResults(
    [
      {
        title: "Apple iPhone 16 128GB",
        source: "eBay",
        link: "https://www.ebay.com/itm/1",
      },
      {
        title: "Apple iPhone 16 128GB",
        source: "Amazon.ae",
        link: "https://www.amazon.ae/dp/B0CHX1W1XY",
        immersive_product_page_token: "TOKEN",
      },
      {
        title: "Apple iPhone 16 128GB T-Mobile",
        source: "Unknown Store",
        link: "https://shop.example.ae/p/1",
      },
    ],
    "iPhone 16 128GB",
  );
  assert.equal(ranked[0].result.source, "Amazon.ae");
  assert.equal(ranked[ranked.length - 1].result.source, "eBay");
});

test("rankShoppingResults preserves non-electronics volume, size and pack attributes", () => {
  const perfume = live.rankShoppingResults(
    [
      {
        title: "Dior Sauvage Eau de Parfum 50ml",
        source: "Amazon.ae",
        link: "https://www.amazon.ae/dp/B000000001",
      },
      {
        title: "Dior Sauvage Eau de Parfum 100 ml",
        source: "Noon",
        link: "https://www.noon.com/uae-en/dior-sauvage/p/ABC/",
      },
      {
        title: "Dior Sauvage Eau de Toilette 100ml",
        source: "Sephora UAE",
        link: "https://www.sephora.ae/en/dior-sauvage-edt-100ml/p/1",
      },
    ],
    "Dior Sauvage 100ml EDP",
  );
  assert.equal(perfume[0].result.title, "Dior Sauvage Eau de Parfum 100 ml");

  const shoes = live.rankShoppingResults(
    [
      {
        title: "Nike Air Zoom Pegasus 41 Running Shoes Size 44",
        source: "Namshi",
        link: "https://www.namshi.com/uae-en/nike-pegasus-41/p/1",
      },
      {
        title: "Nike Air Zoom Pegasus 41 Running Shoes Size 42",
        source: "Amazon.ae",
        link: "https://www.amazon.ae/dp/B000000002",
      },
    ],
    "Nike Pegasus 41 Size 42",
  );
  assert.equal(shoes[0].result.source, "Amazon.ae");
});

test("parseImmersiveProduct rejects merchant search pages as direct_product", () => {
  const parsed = live.parseImmersiveProduct(
    {
      product_results: {
        title: "Apple iPhone 16 128GB",
        stores: [
          {
            name: "Noon",
            link: "https://www.noon.com/uae-en/search?q=iphone+16",
            extracted_price: 1000,
          },
          {
            name: "Amazon.ae",
            link: "https://www.amazon.ae/s?k=iphone+16",
            extracted_price: 1000,
          },
          {
            name: "Noon",
            link: "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
            extracted_price: 3199,
            shipping_extracted: 12,
            extracted_total: 3211,
          },
        ],
      },
    },
    "iphone 16 128gb",
  );

  assert.equal(parsed.offers.length, 1);
  assert.equal(parsed.offers[0].productUrl, "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/");
  assert.equal(parsed.offers[0].linkType, "direct_product");
});

test("fetchLiveUaePrices paginates with page_token + next_page_token and dedupes stores", async () => {
  const calls: URL[] = [];
  let immersivePage = 0;

  await withEnv({ SERPAPI_API_KEY: "test-key" }, async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(typeof input === "string" ? input : input.toString());
      calls.push(url);
      const engine = url.searchParams.get("engine");
      const payload =
        engine === "google_shopping"
          ? {
              shopping_results: [
                {
                  title: "Apple iPhone 16 128GB",
                  link: "https://www.google.com/shopping/product/1",
                  immersive_product_page_token: "TOKEN-1",
                },
              ],
            }
          : immersivePage++ === 0
            ? {
                product_results: {
                  title: "Apple iPhone 16 128GB",
                  image: "https://cdn.example.com/iphone.jpg",
                  stores: [
                    {
                      name: "Amazon.ae",
                      link: "https://www.amazon.ae/dp/B0CHX1W1XY",
                      extracted_price: 3299,
                      shipping: "FREE delivery",
                      shipping_extracted: 0,
                      extracted_total: 3299,
                    },
                    {
                      name: "Noon",
                      link: "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
                      extracted_price: 3199,
                      shipping: "AED 12.00",
                      shipping_extracted: 12,
                      extracted_total: 3211,
                    },
                  ],
                  stores_next_page_token: "NEXT-1",
                },
              }
            : {
                product_results: {
                  title: "Apple iPhone 16 128GB",
                  stores: [
                    {
                      name: "Amazon.ae",
                      link: "https://www.amazon.ae/dp/B0CHX1W1XY?tag=abc",
                      extracted_price: 3000,
                      shipping: "FREE delivery",
                      shipping_extracted: 0,
                      extracted_total: 3000,
                    },
                    {
                      name: "Jumbo",
                      link: "https://www.jumbo.ae/apple-iphone-16/p/123",
                      extracted_price: 3100,
                      shipping: "Free delivery",
                      shipping_extracted: 0,
                      extracted_total: 3100,
                    },
                  ],
                },
              };
      return {
        ok: true,
        status: 200,
        json: async () => payload,
      } as Response;
    }) as typeof fetch;

    try {
      const result = await live.fetchLiveUaePrices("Apple iPhone 16 128GB");
      assert.equal(calls.length, 3, "search + two immersive pages");
      assert.equal(calls[0].searchParams.get("engine"), "google_shopping");
      assert.equal(calls[1].searchParams.get("page_token"), "TOKEN-1");
      assert.equal(calls[1].searchParams.get("more_stores"), "true");
      assert.equal(calls[1].searchParams.get("next_page_token"), null);
      assert.equal(calls[2].searchParams.get("page_token"), "TOKEN-1");
      assert.equal(calls[2].searchParams.get("next_page_token"), "NEXT-1");

      assert.equal(result.offers.length, 3, "duplicate Amazon store merged");
      assert.equal(result.offers[0].retailerName, "Amazon.ae");
      assert.equal(result.offers[0].totalPriceAed, 3000);
      assert.equal(result.offers[0].productUrl, "https://www.amazon.ae/dp/B0CHX1W1XY?tag=abc");
      assert.equal(result.offers[1].retailerName, "Jumbo");
      assert.equal(result.offers[2].retailerName, "Noon");
      assert.equal(result.offers[2].productUrl, "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/");
      assert.equal(result.pagesFetched, 2);
      assert.equal(result.hasMoreStores, false);
      assert.equal(result.productToken, "TOKEN-1");
      assert.equal(result.totalStores, 3);

      for (const offer of result.offers) {
        assert.equal(offer.linkType, "direct_product");
        assert.ok(offer.productUrl.startsWith("https://"));
        assert.ok(!offer.productUrl.includes("google."));
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test("fetchLiveUaePrices stops at SERPAPI_MAX_STORE_PAGES and reports hasMoreStores", async () => {
  assert.ok(
    SERPAPI_MAX_STORE_PAGES >= 1 && SERPAPI_MAX_STORE_PAGES <= 5,
    "configured page cap is clamped 1-5",
  );
  let immersiveCalls = 0;

  await withEnv({ SERPAPI_API_KEY: "test-key" }, async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(typeof input === "string" ? input : input.toString());
      const engine = url.searchParams.get("engine");
      let payload: unknown;
      if (engine === "google_shopping") {
        payload = {
          shopping_results: [
            {
              title: "Apple iPhone 16 128GB",
              link: "https://www.google.com/shopping/product/1",
              immersive_product_page_token: "TOKEN-LOOP",
            },
          ],
        };
      } else {
        immersiveCalls += 1;
        payload = {
          product_results: {
            title: "Apple iPhone 16 128GB",
            stores: [
              {
                name: "Noon",
                link: `https://www.noon.com/uae-en/x/p/P${immersiveCalls}/`,
                extracted_price: 3200 + immersiveCalls,
              },
            ],
            stores_next_page_token: `NEXT-${immersiveCalls}`,
          },
        };
      }
      return {
        ok: true,
        status: 200,
        json: async () => payload,
      } as Response;
    }) as typeof fetch;

    try {
      const result = await live.fetchLiveUaePrices("Apple iPhone 16 128GB");
      assert.equal(immersiveCalls, SERPAPI_MAX_STORE_PAGES);
      assert.equal(result.pagesFetched, SERPAPI_MAX_STORE_PAGES);
      assert.equal(result.hasMoreStores, true);
      assert.equal(result.offers.length, SERPAPI_MAX_STORE_PAGES);
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

test("fetchLiveUaePrices single-step fallback drops Google/search links", async () => {
  await withEnv({ SERPAPI_API_KEY: "test-key" }, async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(typeof input === "string" ? input : input.toString());
      assert.equal(url.searchParams.get("engine"), "google_shopping");
      return {
        ok: true,
        status: 200,
        json: async () => ({
          shopping_results: [
            {
              title: "Apple iPhone 16 128GB",
              source: "Noon",
              link: "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
              extracted_price: 3199,
              delivery: "AED 12.00",
            },
            {
              title: "Apple iPhone 16 128GB",
              source: "Sharaf DG",
              direct_link: "https://www.sharafdg.com/product/123",
              extracted_price: 3100,
              delivery: "Free delivery",
            },
            {
              title: "Apple iPhone 16 128GB",
              source: "Amazon.ae",
              link: "https://www.google.com/shopping/product/123",
              extracted_price: 2900,
            },
            {
              title: "Apple iPhone 16 128GB",
              source: "Jumbo",
              link: "https://www.jumbo.ae/search/iphone-16",
              extracted_price: 2800,
            },
          ],
        }),
      } as Response;
    }) as typeof fetch;

    try {
      const result = await live.fetchLiveUaePrices("Apple iPhone 16 128GB");
      assert.equal(result.offers.length, 2);
      assert.equal(result.offers[0].retailerName, "Sharaf DG");
      assert.equal(result.offers[0].totalPriceAed, 3100);
      assert.equal(result.offers[1].retailerName, "Noon");
      assert.equal(result.offers[1].totalPriceAed, 3211);
      assert.equal(result.productToken, null);
      assert.equal(result.pagesFetched, 1);
      for (const offer of result.offers) {
        assert.equal(offer.linkType, "direct_product");
        assert.ok(offer.productUrl.startsWith("https://"));
      }
    } finally {
      globalThis.fetch = originalFetch;
    }
  });
});

/* -------------------------------------------------------------------------- */
/*  5. Supabase cache read/write paths (mocked client)                        */
/* -------------------------------------------------------------------------- */

test("fresh Supabase cache returns source cache without calling SerpApi", async () => {
  const seed = seedCachedProduct({ fresh: true });
  const db = createFakeDb({
    ...seed,
    offers: [
      ...seed.offers,
      {
        id: "offer-old-2",
        product_id: "prod-1",
        retailer_name: "Noon",
        base_price_aed: 3199,
        shipping_aed: 12,
        total_price_aed: 3211,
        condition: "New",
        warranty_type: "Check Retailer",
        in_stock: true,
        product_url: "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
        trustpilot_search_url: "",
        link_type: "direct_product",
        fetched_at: new Date().toISOString(),
      },
    ],
    history: [
      {
        product_id: "prod-1",
        lowest_total_aed: 3299,
        lowest_retailer: "Amazon.ae",
        offer_count: 2,
        recorded_at: "2026-12-20T06:00:00.000Z",
      },
      {
        product_id: "prod-1",
        lowest_total_aed: 3211,
        lowest_retailer: "Noon",
        offer_count: 2,
        recorded_at: "2026-12-21T06:00:00.000Z",
      },
    ],
  });

  await withEnv({ ...clearAffiliateEnv(), SERPAPI_API_KEY: "test-key" }, async () => {
    const originalFetch = globalThis.fetch;
    let fetchCalls = 0;
    globalThis.fetch = (async () => {
      fetchCalls += 1;
      throw new Error("SerpApi must not be called on a fresh cache hit");
    }) as typeof fetch;

    currentClient = createFakeSupabase(db);
    try {
      const result = await live.getComparison("Apple iPhone 16 128GB");
      assert.equal(result.source, "cache");
      assert.equal(result.isFallback, false);
      assert.equal(fetchCalls, 0);
      assert.equal(result.product?.name, "Apple iPhone 16 128GB");
      assert.equal(result.offers.length, 2);
      assert.equal(result.offers[0].store.name, "Noon");
      assert.equal(result.offers[0].totalPriceAed, 3211);
      assert.equal(result.offers[0].isSearchLink, false);
      assert.equal(
        result.offers[0].affiliateUrl,
        "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
      );
      assert.equal(result.offers[1].store.name, "Amazon.ae");
      for (const offer of result.offers) {
        assert.ok(offer.affiliateUrl?.startsWith("https://"));
        assert.ok(!offer.affiliateUrl?.includes("google."));
      }
      assert.equal(result.history?.length, 2);
      assert.equal(result.priceChange?.deltaAed, -88);
      assert.equal(result.priceChange?.direction, "dropped");
      assert.equal(db.offers.length, 2, "cache read does not mutate offers");
    } finally {
      globalThis.fetch = originalFetch;
      currentClient = null;
    }
  });
});

test("stale cache refreshes live, persists product/offers/history, then reads as cache", async () => {
  const seed = seedCachedProduct({ fresh: false, lowestHistory: 3399 });
  const db = createFakeDb(seed);

  await withEnv({ ...clearAffiliateEnv(), SERPAPI_API_KEY: "test-key" }, async () => {
    const originalFetch = globalThis.fetch;
    const engines: string[] = [];
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(typeof input === "string" ? input : input.toString());
      const engine = url.searchParams.get("engine") ?? "";
      engines.push(engine);
      const payload =
        engine === "google_shopping"
          ? {
              shopping_results: [
                {
                  title: "Apple iPhone 16 128GB",
                  link: "https://www.google.com/shopping/product/redirect",
                  immersive_product_page_token: "TOKEN-IPHONE",
                },
              ],
            }
          : {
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
                    link: "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
                    extracted_price: 3199,
                    shipping: "AED 12.00",
                    shipping_extracted: 12,
                    extracted_total: 3211,
                  },
                ],
              },
            };
      return {
        ok: true,
        status: 200,
        json: async () => payload,
      } as Response;
    }) as typeof fetch;

    currentClient = createFakeSupabase(db);
    try {
      const liveResult = await live.getComparison("Apple iPhone 16 128GB");
      assert.equal(liveResult.source, "live");
      assert.equal(liveResult.isFallback, false);
      assert.deepEqual(engines, [
        "google_shopping",
        "google_immersive_product",
      ]);
      assert.equal(liveResult.offers.length, 2);
      assert.equal(liveResult.offers[0].store.name, "Noon");
      assert.equal(liveResult.offers[0].totalPriceAed, 3211);
      assert.equal(liveResult.totalStores, 2);
      assert.equal(liveResult.hasMoreStores, false);

      assert.equal(db.upsertCalls.length, 1);
      assert.equal(
        db.upsertCalls[0].payload.query_normalized,
        "apple iphone 16 128gb",
      );
      assert.deepEqual(db.upsertCalls[0].options, {
        onConflict: "query_normalized",
      });

      assert.equal(
        db.offers.length,
        2,
        "old offer replaced, not appended",
      );
      assert.ok(
        db.offers.every(
          (row) =>
            row.link_type === "direct_product" &&
            String(row.product_url).startsWith("https://") &&
            !String(row.product_url).includes("google."),
        ),
      );

      assert.equal(db.historyInserts.length, 1);
      assert.equal(db.historyInserts[0].lowest_total_aed, 3211);
      assert.equal(db.historyInserts[0].lowest_retailer, "Noon");
      assert.equal(db.historyInserts[0].offer_count, 2);
      assert.equal(liveResult.priceChange?.deltaAed, -188);
      assert.equal(liveResult.priceChange?.direction, "dropped");
      assert.equal(liveResult.history?.length, 2);

      const fetchCountAfterLive = engines.length;
      const cached = await live.getComparison("Apple iPhone 16 128GB");
      assert.equal(cached.source, "cache");
      assert.equal(
        engines.length,
        fetchCountAfterLive,
        "second call served from persisted cache",
      );
      assert.equal(cached.offers.length, 2);
      assert.equal(cached.offers[0].totalPriceAed, 3211);
      assert.equal(cached.product?.name, "Apple iPhone 16 128GB");
    } finally {
      globalThis.fetch = originalFetch;
      currentClient = null;
    }
  });
});

test("persist failures fall back to live memory results and tolerate missing history", async () => {
  await withEnv({ ...clearAffiliateEnv(), SERPAPI_API_KEY: "test-key" }, async () => {
    const originalFetch = globalThis.fetch;
    const shoppingPayload = {
      shopping_results: [
        {
          title: "Apple iPhone 16 128GB",
          link: "https://www.google.com/shopping/product/redirect",
          immersive_product_page_token: "TOKEN-FAIL",
        },
      ],
    };
    const immersivePayload = {
      product_results: {
        title: "Apple iPhone 16 128GB",
        stores: [
          {
            name: "Noon",
            link: "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/",
            extracted_price: 3199,
            shipping_extracted: 12,
            extracted_total: 3211,
          },
          {
            name: "Amazon.ae",
            link: "https://www.amazon.ae/dp/B0CHX1W1XY",
            extracted_price: 3299,
            shipping_extracted: 0,
            extracted_total: 3299,
          },
        ],
      },
    };
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = new URL(typeof input === "string" ? input : input.toString());
      return {
        ok: true,
        status: 200,
        json: async () =>
          url.searchParams.get("engine") === "google_shopping"
            ? shoppingPayload
            : immersivePayload,
      } as Response;
    }) as typeof fetch;

    try {
      const failingDb = createFakeDb({ failures: { productUpsert: true } });
      currentClient = createFakeSupabase(failingDb);
      const noPersist = await live.getComparison("Apple iPhone 16 128GB");
      assert.equal(noPersist.source, "live");
      assert.equal(noPersist.offers.length, 2);
      assert.equal(noPersist.offers[0].store.name, "Noon");
      assert.equal(noPersist.offers[0].affiliateUrl, "https://www.noon.com/uae-en/apple-iphone-16-128gb/p/ABC/");
      assert.equal(failingDb.offers.length, 0);

      const historyDb = createFakeDb({
        ...seedCachedProduct({ fresh: false }),
        history: [],
        failures: { historyInsert: true },
      });
      currentClient = createFakeSupabase(historyDb);
      const noHistory = await live.getComparison("Apple iPhone 16 128GB");
      assert.equal(noHistory.source, "live");
      assert.equal(noHistory.offers.length, 2);
      assert.equal(historyDb.offers.length, 2, "offers still saved");
      assert.equal(historyDb.historyInserts.length, 1, "history insert attempted");
      assert.equal(noHistory.history?.length, 1, "single current snapshot fallback");
      assert.equal(noHistory.priceChange, null);
    } finally {
      globalThis.fetch = originalFetch;
      currentClient = null;
    }
  });
});

test("getComparison uses in-memory cache when Supabase is not configured", async () => {
  currentClient = null;
  await withEnv(
    {
      ...clearAffiliateEnv(),
      NEXT_PUBLIC_SUPABASE_URL: undefined,
      SUPABASE_SERVICE_ROLE_KEY: undefined,
      SERPAPI_API_KEY: "test-key",
    },
    async () => {
      const originalFetch = globalThis.fetch;
      let calls = 0;
      globalThis.fetch = (async (input: RequestInfo | URL) => {
        calls += 1;
        const url = new URL(typeof input === "string" ? input : input.toString());
        const payload =
          url.searchParams.get("engine") === "google_shopping"
            ? {
                shopping_results: [
                  {
                    title: "QA Widget 9000",
                    link: "https://www.google.com/shopping/product/1",
                    immersive_product_page_token: "TOKEN-MEM",
                  },
                ],
              }
            : {
                product_results: {
                  title: "QA Widget 9000",
                  stores: [
                    {
                      name: "Noon",
                      link: "https://www.noon.com/uae-en/qa-widget-9000/p/QA/",
                      extracted_price: 500,
                      shipping_extracted: 0,
                    },
                    {
                      name: "Amazon.ae",
                      link: "https://www.amazon.ae/dp/B0QAQAQAQA",
                      extracted_price: 520,
                      shipping_extracted: 0,
                    },
                  ],
                },
              };
        return {
          ok: true,
          status: 200,
          json: async () => payload,
        } as Response;
      }) as typeof fetch;

      try {
        const first = await live.getComparison("QA Widget 9000");
        assert.equal(first.source, "live");
        assert.equal(first.offers.length, 2);
        assert.equal(calls, 2);

        const second = await live.getComparison("QA Widget 9000");
        assert.equal(second.source, "cache");
        assert.equal(calls, 2, "memory cache avoided another live fetch");
        assert.equal(second.offers[0].store.name, "Noon");
      } finally {
        globalThis.fetch = originalFetch;
      }
    },
  );
});

test("buildFallbackResponse only matches an exact sample slug", () => {
  const exact = live.buildFallbackResponse(
    "iPhone 16 128GB",
    "iphone 16 128gb",
    "sample",
  );
  assert.equal(exact.source, "fallback");
  assert.equal(exact.isFallback, true);
  assert.ok(exact.product);
  assert.ok(exact.offers.length > 0);

  const loose = live.buildFallbackResponse(
    "iPhone 16 128GB Titanium Ultra",
    "iphone 16 128gb titanium ultra",
    "sample",
  );
  assert.equal(loose.product, null);
  assert.equal(loose.offers.length, 0);
});

/* -------------------------------------------------------------------------- */
/*  6. cron auth, fail-closed production, limit clamp                         */
/* -------------------------------------------------------------------------- */

test("cron fails closed in production when CRON_SECRET is missing", async () => {
  await withEnv(
    {
      NODE_ENV: "production",
      CRON_SECRET: undefined,
      SERPAPI_API_KEY: "test-key",
    },
    async () => {
      const res = await cronRoute.GET(
        new Request("http://localhost/api/cron/refresh-prices"),
      );
      assert.equal(res.status, 401);
      assert.equal(res.headers.get("cache-control"), "no-store");
    },
  );
});

test("refreshStaleProducts clamps batch limit to 1-3", async () => {
  const db = createFakeDb();
  const client = createFakeSupabase(db) as never;

  const first = await live.refreshStaleProducts(client, 99);
  const second = await live.refreshStaleProducts(client, 0);
  const third = await live.refreshStaleProducts(client, -5);
  const fourth = await live.refreshStaleProducts(client, 2);

  assert.deepEqual(db.staleLimitCalls, [3, 2, 1, 2]);
  for (const summary of [first, second, third, fourth]) {
    assert.equal(summary.refreshed, 0);
    assert.equal(summary.failed, 0);
    assert.equal(summary.unchanged, 0);
  }
});

/* -------------------------------------------------------------------------- */
/*  7. site URL normalization                                                 */
/* -------------------------------------------------------------------------- */

test("resolveSiteUrl normalizes configured and deployment URLs", async () => {
  await withEnv(
    {
      NEXT_PUBLIC_SITE_URL: " https://Pricely.Example.com/ae/ ",
      VERCEL_PROJECT_PRODUCTION_URL: undefined,
      VERCEL_URL: undefined,
      PORT: undefined,
    },
    () => {
      assert.equal(resolveSiteUrl(), "https://pricely.example.com/ae");
    },
  );

  await withEnv(
    {
      NEXT_PUBLIC_SITE_URL: "pricely.example.com",
      VERCEL_PROJECT_PRODUCTION_URL: undefined,
      VERCEL_URL: undefined,
    },
    () => {
      assert.equal(resolveSiteUrl(), "https://pricely.example.com");
    },
  );

  await withEnv(
    {
      NEXT_PUBLIC_SITE_URL: "javascript:alert(1)",
      VERCEL_PROJECT_PRODUCTION_URL: "pricely.vercel.app",
      VERCEL_URL: undefined,
    },
    () => {
      assert.equal(resolveSiteUrl(), "https://pricely.vercel.app");
    },
  );

  await withEnv(
    {
      NEXT_PUBLIC_SITE_URL: undefined,
      VERCEL_PROJECT_PRODUCTION_URL: undefined,
      VERCEL_URL: undefined,
      PORT: "4321",
    },
    () => {
      assert.equal(resolveSiteUrl(), "http://localhost:4321");
    },
  );
});

/* -------------------------------------------------------------------------- */
/*  product image selection                                                   */
/* -------------------------------------------------------------------------- */

test("isUsableProductImageUrl accepts real HTTPS photos only", () => {
  assert.equal(
    isUsableProductImageUrl("https://m.media-amazon.com/images/I/511YIUkcBYL.jpg"),
    true,
  );
  assert.equal(isUsableProductImageUrl("http://cdn.example.com/photo.jpg"), false);
  assert.equal(isUsableProductImageUrl("data:image/png;base64,AAAA"), false);
  assert.equal(isUsableProductImageUrl("https://cdn.example.com/icon.svg"), false);
  assert.equal(isUsableProductImageUrl("https://cdn.example.com/1x1.gif"), false);
  assert.equal(isUsableProductImageUrl("https://cdn.example.com/spacer.png"), false);
  assert.equal(isUsableProductImageUrl("not a url"), false);
  assert.equal(isUsableProductImageUrl(undefined), false);
});

test("selectProductImages prefers merchant originals over Google thumbnails", () => {
  const images = selectProductImages([
    "https://encrypted-tbn1.gstatic.com/shopping?q=tbn:abc",
    "https://m.media-amazon.com/images/I/511YIUkcBYL.jpg",
    "https://serpapi.com/images/url/xyz",
  ]);

  assert.equal(images[0], "https://m.media-amazon.com/images/I/511YIUkcBYL.jpg");
  assert.equal(images.length, 3);
});

test("selectProductImages de-duplicates, filters unsafe URLs and caps at six", () => {
  const candidates = [
    "https://cdn.example.com/a.jpg",
    "https://cdn.example.com/a.jpg",
    "http://cdn.example.com/insecure.jpg",
    "https://cdn.example.com/icon.svg",
    "https://cdn.example.com/b.jpg",
    "https://cdn.example.com/c.jpg",
    "https://cdn.example.com/d.jpg",
    "https://cdn.example.com/e.jpg",
    "https://cdn.example.com/f.jpg",
    "https://cdn.example.com/g.jpg",
  ];

  const images = selectProductImages(candidates, 6);
  assert.equal(images.length, 6);
  assert.equal(new Set(images).size, 6);
  assert.ok(!images.includes("http://cdn.example.com/insecure.jpg"));
  assert.ok(!images.includes("https://cdn.example.com/icon.svg"));
  assert.equal(images[0], "https://cdn.example.com/a.jpg");
});

test("parseImmersiveProduct exposes a gallery from product_results.thumbnails", () => {
  const parsed = live.parseImmersiveProduct(
    {
      product_results: {
        title: "Apple iPhone 16 128GB",
        thumbnails: [
          "https://m.media-amazon.com/images/I/511YIUkcBYL.jpg",
          "https://encrypted-tbn2.gstatic.com/shopping?q=tbn:def",
          "http://insecure.example.com/photo.jpg",
        ],
        stores: [],
      },
    },
    "iPhone 16 128GB",
  );

  assert.equal(parsed.imageUrl, "https://m.media-amazon.com/images/I/511YIUkcBYL.jpg");
  assert.deepEqual(parsed.images, [
    "https://m.media-amazon.com/images/I/511YIUkcBYL.jpg",
    "https://encrypted-tbn2.gstatic.com/shopping?q=tbn:def",
  ]);
});
