import type { SupabaseClient } from "@supabase/supabase-js";

import {
  buildRetailerSearchUrl,
  normalizeHttpUrl,
  wrapAffiliateUrl,
} from "@/lib/affiliates/wrapLink";
import { mockStores, productViews, storeMap } from "@/lib/mock-data";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Category,
  CompareResponse,
  Condition,
  OfferWithStore,
  Product,
  ProductIcon,
  ShopTrustRecord,
  Store,
  StoreType,
  WarrantyType,
} from "@/types/pricely";

/**
 * Automated live UAE price engine.
 *
 *   1. Look up the normalized query in Supabase (`products` + `offers`).
 *      Results younger than 6 hours are returned immediately as `cache`.
 *   2. Otherwise fetch live UAE Google Shopping results (gl=ae, hl=en) via
 *      SerpApi, parse retailer / price / delivery / condition / URL, upsert
 *      the product, replace its offers and return them as `live`.
 *   3. Any missing configuration, upstream error or empty result set falls
 *      back to the bundled sample catalogue with `isFallback: true`.
 */

export const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
export const CACHE_TTL_HOURS = 6;

const SERPAPI_ENDPOINT = "https://serpapi.com/search.json";

/* -------------------------------------------------------------------------- */
/*  normalization helpers                                                     */
/* -------------------------------------------------------------------------- */

export function normalizeQuery(query: string): string {
  return query.trim().replace(/\s+/g, " ").toLowerCase();
}

export function slugifyQuery(query: string): string {
  const slug = normalizeQuery(query)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || "product";
}

export function buildTrustpilotSearchUrl(retailerName: string): string {
  return `https://www.trustpilot.com/search?query=${encodeURIComponent(retailerName)}`;
}

function humanizeQuery(query: string): string {
  return query
    .trim()
    .replace(/\s+/g, " ")
    .replace(/\b([a-z])/g, (match) => match.toUpperCase());
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function toNumber(value: unknown): number {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string") {
    const parsed = Number(value.replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

/* -------------------------------------------------------------------------- */
/*  inference helpers                                                         */
/* -------------------------------------------------------------------------- */

const CATEGORY_VALUES: Category[] = [
  "Smartphones",
  "Laptops",
  "Audio",
  "Smartwatches",
  "Other Tech",
];

function isCategory(value: string | null | undefined): value is Category {
  return Boolean(value) && CATEGORY_VALUES.includes(value as Category);
}

function inferCategory(text: string): Category {
  if (/headphone|earbud|airpods|speaker|soundbar|audio|wh-?1000|momentum|buds/i.test(text))
    return "Audio";
  if (/smartwatch|apple watch|galaxy watch|watch\b|fitness band/i.test(text))
    return "Smartwatches";
  if (/laptop|macbook|notebook|chromebook|xps|thinkpad|ideapad|surface/i.test(text))
    return "Laptops";
  if (/iphone|galaxy s|pixel|smartphone|phone|redmi|xiaomi/i.test(text))
    return "Smartphones";
  return "Other Tech";
}

function inferIcon(text: string, category: Category): ProductIcon {
  if (category === "Audio") return "headphones";
  if (category === "Smartwatches") return "watch";
  if (category === "Laptops") return "laptop";
  if (/watch/i.test(text)) return "watch";
  if (/laptop|macbook/i.test(text)) return "laptop";
  if (/headphone|earbud|airpods|speaker/i.test(text)) return "headphones";
  return "smartphone";
}

function inferBrand(title: string, query: string): string {
  const source = title.trim() || query.trim();
  const first = source.split(/\s+/)[0] ?? "";
  return first.replace(/[^\w&-]/g, "") || "Brand";
}

function normalizeCondition(value: string | null | undefined): Condition {
  if (value && /refurb|renewed|used|pre-?owned|second/i.test(value)) {
    return "Refurbished";
  }
  return "New";
}

function normalizeWarranty(value: string | null | undefined): WarrantyType {
  switch (value) {
    case "UAE Official Warranty":
    case "Seller Warranty":
    case "International":
      return value;
    default:
      return "Check Retailer";
  }
}

/* -------------------------------------------------------------------------- */
/*  store + trust synthesis for live retailers                                */
/* -------------------------------------------------------------------------- */

const KNOWN_RETAILERS: { pattern: RegExp; storeKey: string }[] = [
  { pattern: /amazon/i, storeKey: "amazon" },
  { pattern: /noon/i, storeKey: "noon" },
  { pattern: /sharaf/i, storeKey: "sharaf" },
  { pattern: /jumbo/i, storeKey: "jumbo" },
  { pattern: /e-?max\b|emax/i, storeKey: "emax" },
  { pattern: /carrefour/i, storeKey: "carrefour" },
  { pattern: /^apple(\s|$)|apple store/i, storeKey: "apple" },
  { pattern: /\becity\b/i, storeKey: "ecity" },
  { pattern: /al\s*falak/i, storeKey: "alfalak" },
  { pattern: /gulf\s*tech/i, storeKey: "gulftech" },
  { pattern: /dubai\s*tech/i, storeKey: "dubaitech" },
];

const LIVE_PALETTE = [
  "#0f766e",
  "#7c3aed",
  "#b45309",
  "#0369a1",
  "#be123c",
  "#4338ca",
  "#065f46",
  "#9a3412",
  "#1d4ed8",
  "#334155",
];

function hashString(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function initialsFor(name: string): string {
  const words = name
    .replace(/[^\w\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return name.replace(/[^\w]/g, "").slice(0, 2).toUpperCase() || "ST";
}

function websiteFor(retailerName: string, productUrl: string): string {
  try {
    const origin = new URL(productUrl).origin;
    if (/^https?:\/\//i.test(origin)) return origin;
  } catch {
    // fall through
  }
  return `https://www.google.com/search?q=${encodeURIComponent(`${retailerName} UAE`)}`;
}

function resolveStore(retailerName: string, productUrl: string): Store {
  const normalized = retailerName.trim().toLowerCase();
  const known = KNOWN_RETAILERS.find((entry) => entry.pattern.test(normalized));
  if (known) {
    const base = storeMap[known.storeKey] ?? mockStores.find((s) => s.id === known.storeKey);
    if (base) {
      return {
        ...base,
        id: base.id,
        name: retailerName.trim() || base.name,
        website: websiteFor(retailerName, productUrl),
      };
    }
  }

  const match = mockStores.find(
    (store) => store.name.toLowerCase() === normalized || store.id === normalized,
  );
  if (match) {
    return { ...match, name: retailerName.trim() || match.name };
  }

  const color = LIVE_PALETTE[hashString(normalized) % LIVE_PALETTE.length];
  return {
    id: `live-${slugifyQuery(retailerName)}`,
    name: retailerName.trim(),
    short: initialsFor(retailerName.trim()),
    color,
    text: "#ffffff",
    website: websiteFor(retailerName, productUrl),
    storeType: "Independent Store" satisfies StoreType,
  };
}

function buildLiveTrust(
  store: Store,
  retailerName: string,
  trustpilotSearchUrl: string,
): ShopTrustRecord {
  return {
    id: `trust-live-${store.id}`,
    storeId: store.id,
    sellerName: retailerName,
    score: 0,
    reviewCount: 0,
    trustpilotRating: 0,
    trustpilotProfileUrl: trustpilotSearchUrl,
    trustpilotSearchUrl,
    isLive: true,
    hasUaePhysicalAddress: false,
    domainAgeYears: 0,
    userReportCount: 0,
    verified: false,
    sinceYear: 0,
    fulfilment: "Listed on Google Shopping (UAE)",
    breakdown: { reputation: 0, authenticity: 0, delivery: 0, returns: 0 },
  };
}

/* -------------------------------------------------------------------------- */
/*  SerpApi fetch + parsing                                                   */
/* -------------------------------------------------------------------------- */

interface RawShoppingResult {
  title?: string;
  source?: string;
  price?: string;
  extracted_price?: number | string;
  delivery?: string;
  link?: string;
  product_link?: string;
  direct_link?: string;
  image?: string;
  thumbnail?: string;
  second_hand_condition?: string;
  condition?: string;
  /** SerpApi product grouping fields — used to keep one exact product family. */
  product_id?: string;
  immersive_product_page_token?: string;
}

export interface ParsedLiveOffer {
  retailerName: string;
  basePriceAed: number;
  shippingAed: number;
  totalPriceAed: number;
  condition: Condition;
  productUrl: string;
  trustpilotSearchUrl: string;
}

export interface ParsedLiveResult {
  title: string;
  imageUrl: string | null;
  offers: ParsedLiveOffer[];
}

function extractPrice(item: RawShoppingResult): number | null {
  const extracted = toNumber(item.extracted_price);
  if (extracted > 0) return round2(extracted);

  if (typeof item.price === "string") {
    const match = item.price.replace(/,/g, "").match(/([\d]+(?:\.\d+)?)/);
    if (match) {
      const value = Number(match[1]);
      if (Number.isFinite(value) && value > 0) return round2(value);
    }
  }
  return null;
}

function extractShipping(delivery: string | undefined): number {
  if (!delivery) return 0;
  const text = String(delivery);
  if (/free/i.test(text)) return 0;

  const currencyFirst = text.match(
    /(?:AED|Dhs?\.?|د\.?\s?إ)\s*([\d,]+(?:\.\d+)?)/i,
  );
  if (currencyFirst) {
    return round2(Number(currencyFirst[1].replace(/,/g, "")) || 0);
  }
  const currencyLast = text.match(
    /([\d,]+(?:\.\d+)?)\s*(?:AED|Dhs?\.?)/i,
  );
  if (currencyLast) {
    return round2(Number(currencyLast[1].replace(/,/g, "")) || 0);
  }
  return 0;
}

function hostnameFallback(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "UAE retailer";
  }
}

function productGroupToken(item: RawShoppingResult): string {
  const token = item.immersive_product_page_token;
  if (typeof token === "string" && token.trim()) return token.trim();
  const id = item.product_id;
  if (typeof id === "string" && id.trim()) return id.trim();
  return "";
}

/**
 * SerpApi can mix variants in one shopping response. When product grouping
 * tokens are present, keep only the largest group so every offer describes the
 * same product (storage/colour/etc.) as the title shown next to it.
 */
function scopeToProductGroup(results: RawShoppingResult[]): RawShoppingResult[] {
  const counts = new Map<string, number>();
  for (const item of results) {
    const token = productGroupToken(item);
    if (token) counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  let bestToken = "";
  let bestCount = 0;
  for (const [token, count] of counts) {
    if (count > bestCount) {
      bestToken = token;
      bestCount = count;
    }
  }
  if (bestToken && bestCount >= 2) {
    return results.filter((item) => productGroupToken(item) === bestToken);
  }
  return results;
}

/**
 * Prefer a direct merchant URL. Google Shopping redirect links are accepted only
 * as a last resort so a valid offer is never dropped, but direct links win.
 */
function pickProductUrl(item: RawShoppingResult): string | null {
  const candidates = [item.direct_link, item.product_link, item.link];
  let googleFallback: string | null = null;

  for (const candidate of candidates) {
    if (typeof candidate !== "string") continue;
    const normalized = normalizeHttpUrl(candidate);
    if (!normalized) continue;
    let parsed: URL;
    try {
      parsed = new URL(normalized);
    } catch {
      continue;
    }
    const href = parsed.toString();
    if (/google\./i.test(parsed.hostname) || /^\/shopping/i.test(parsed.pathname)) {
      googleFallback ??= href;
      continue;
    }
    return href;
  }

  return googleFallback;
}

function parseShoppingResults(
  results: RawShoppingResult[],
  query: string,
): ParsedLiveResult {
  const offers: ParsedLiveOffer[] = [];
  let title = "";
  let imageUrl: string | null = null;
  const seen = new Set<string>();

  for (const item of scopeToProductGroup(results)) {
    if (!item || typeof item !== "object") continue;

    const basePriceAed = extractPrice(item);
    if (basePriceAed === null) continue;

    const url = pickProductUrl(item);
    if (!url) continue;

    const retailerName =
      (typeof item.source === "string" && item.source.trim()) ||
      hostnameFallback(url);
    if (!retailerName) continue;

    const shippingAed = extractShipping(item.delivery);
    const condition = normalizeCondition(
      item.second_hand_condition ?? item.condition,
    );
    const key = `${retailerName.toLowerCase()}|${Math.round(basePriceAed * 100)}|${url}`;
    if (seen.has(key)) continue;
    seen.add(key);

    if (!title && typeof item.title === "string" && item.title.trim()) {
      title = item.title.trim();
    }
    if (!imageUrl) {
      const candidate = item.image || item.thumbnail;
      if (typeof candidate === "string" && /^https?:\/\//i.test(candidate)) {
        imageUrl = candidate;
      }
    }

    offers.push({
      retailerName,
      basePriceAed,
      shippingAed,
      totalPriceAed: round2(basePriceAed + shippingAed),
      condition,
      productUrl: url,
      trustpilotSearchUrl: buildTrustpilotSearchUrl(retailerName),
    });
  }

  offers.sort((a, b) => a.totalPriceAed - b.totalPriceAed);

  return {
    title: (title || humanizeQuery(query)).slice(0, 160),
    imageUrl,
    offers,
  };
}

export async function fetchLiveUaePrices(
  query: string,
): Promise<ParsedLiveResult> {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error("SERPAPI_API_KEY is not configured");
  }

  const url = new URL(SERPAPI_ENDPOINT);
  url.searchParams.set("engine", "google_shopping");
  url.searchParams.set("q", query);
  url.searchParams.set("gl", "ae");
  url.searchParams.set("hl", "en");
  url.searchParams.set("api_key", apiKey);

  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`SerpApi responded with HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    error?: string;
    shopping_results?: RawShoppingResult[];
  };

  if (payload.error) {
    throw new Error(`SerpApi error: ${payload.error}`);
  }

  const results = Array.isArray(payload.shopping_results)
    ? payload.shopping_results
    : [];

  return parseShoppingResults(results, query);
}

/* -------------------------------------------------------------------------- */
/*  database row types + mapping                                              */
/* -------------------------------------------------------------------------- */

interface ProductRow {
  id: string;
  slug: string;
  query_normalized: string;
  title: string;
  image_url: string | null;
  category: string | null;
  last_fetched_at: string;
  created_at?: string;
  updated_at?: string;
}

interface OfferRow {
  id: string;
  product_id: string;
  retailer_name: string;
  base_price_aed: number | string;
  shipping_aed: number | string;
  total_price_aed: number | string;
  condition: string;
  warranty_type: string;
  in_stock: boolean;
  product_url: string;
  trustpilot_search_url: string;
  fetched_at: string;
}

function mapProductRow(row: ProductRow): Product {
  const text = `${row.title} ${row.query_normalized}`;
  const category = isCategory(row.category) ? row.category : inferCategory(text);
  return {
    id: row.id,
    slug: row.slug,
    name: row.title,
    exactModelNumber: "See retailer listing",
    gtinBarcode: "Not listed",
    brand: inferBrand(row.title, row.query_normalized),
    category,
    icon: inferIcon(text, category),
    specs: [],
    blurb:
      "Live UAE offers aggregated from Google Shopping. Confirm the exact variant (storage, colour, region) and current stock on the retailer's page before buying.",
    rating: 0,
    reviewCount: 0,
    trending: false,
    imageUrl: row.image_url ?? undefined,
    isLive: true,
  };
}

function mapOfferRow(row: OfferRow, product: Product): OfferWithStore {
  const retailerName = row.retailer_name;
  const basePriceAed = round2(toNumber(row.base_price_aed));
  const shippingAed = round2(toNumber(row.shipping_aed));
  const rawProductUrl = typeof row.product_url === "string" ? row.product_url.trim() : "";
  const wrappedUrl = wrapAffiliateUrl(rawProductUrl, retailerName);
  const trustpilotSearchUrl =
    row.trustpilot_search_url || buildTrustpilotSearchUrl(retailerName);
  const store = resolveStore(retailerName, rawProductUrl);
  const isSearchLink = !wrappedUrl;
  const affiliateUrl =
    wrappedUrl ||
    buildRetailerSearchUrl(retailerName, product.name, store.website).href;

  return {
    id: row.id,
    productSlug: product.slug,
    storeId: store.id,
    storeType: store.storeType,
    condition: normalizeCondition(row.condition),
    basePriceAed,
    shippingAed,
    vatIncluded: true,
    warrantyType: normalizeWarranty(row.warranty_type),
    inStock: row.in_stock !== false,
    lastVerifiedAt: row.fetched_at,
    affiliateUrl,
    isSearchLink,
    isLive: true,
    store,
    shopTrust: buildLiveTrust(store, retailerName, trustpilotSearchUrl),
  };
}

function mapParsedOfferToView(
  parsed: ParsedLiveOffer,
  product: Product,
  index: number,
): OfferWithStore {
  const store = resolveStore(parsed.retailerName, parsed.productUrl);
  const trustpilotSearchUrl =
    parsed.trustpilotSearchUrl || buildTrustpilotSearchUrl(parsed.retailerName);
  const wrappedUrl = wrapAffiliateUrl(parsed.productUrl, parsed.retailerName);
  const isSearchLink = !wrappedUrl;
  const affiliateUrl =
    wrappedUrl ||
    buildRetailerSearchUrl(parsed.retailerName, product.name, store.website).href;
  return {
    id: `live-${product.slug}-${index}`,
    productSlug: product.slug,
    storeId: store.id,
    storeType: store.storeType,
    condition: parsed.condition,
    basePriceAed: parsed.basePriceAed,
    shippingAed: parsed.shippingAed,
    vatIncluded: true,
    warrantyType: "Check Retailer",
    inStock: true,
    lastVerifiedAt: new Date().toISOString(),
    affiliateUrl,
    isSearchLink,
    isLive: true,
    store,
    shopTrust: buildLiveTrust(store, parsed.retailerName, trustpilotSearchUrl),
  };
}

/* -------------------------------------------------------------------------- */
/*  in-memory cache (used when Supabase is not configured)                    */
/* -------------------------------------------------------------------------- */

interface MemoryCacheEntry {
  product: Product;
  offers: OfferWithStore[];
  fetchedAt: string;
  storedAt: number;
}

const globalForCache = globalThis as unknown as {
  __pricelyLiveCache?: Map<string, MemoryCacheEntry>;
};

function liveMemoryCache(): Map<string, MemoryCacheEntry> {
  if (!globalForCache.__pricelyLiveCache) {
    globalForCache.__pricelyLiveCache = new Map();
  }
  return globalForCache.__pricelyLiveCache;
}

function readMemoryCache(queryNormalized: string): MemoryCacheEntry | null {
  const entry = liveMemoryCache().get(queryNormalized);
  if (!entry) return null;
  if (Date.now() - entry.storedAt > CACHE_TTL_MS) {
    liveMemoryCache().delete(queryNormalized);
    return null;
  }
  return entry;
}

function writeMemoryCache(queryNormalized: string, entry: MemoryCacheEntry) {
  const cache = liveMemoryCache();
  if (cache.size > 200) {
    const oldestKey = cache.keys().next().value;
    if (oldestKey) cache.delete(oldestKey);
  }
  cache.set(queryNormalized, entry);
}

/* -------------------------------------------------------------------------- */
/*  Supabase cache read/write                                                 */
/* -------------------------------------------------------------------------- */

interface CachedResult {
  product: Product;
  offers: OfferWithStore[];
  fetchedAt: string;
  fresh: boolean;
}

async function readSupabaseCache(
  supabase: SupabaseClient,
  queryNormalized: string,
): Promise<CachedResult | null> {
  const { data: productRow, error: productError } = await supabase
    .from("products")
    .select("*")
    .eq("query_normalized", queryNormalized)
    .maybeSingle();

  if (productError || !productRow) return null;
  const row = productRow as ProductRow;

  const fetchedMs = new Date(row.last_fetched_at).getTime();
  if (!Number.isFinite(fetchedMs)) return null;
  if (Date.now() - fetchedMs > CACHE_TTL_MS) return null;

  const { data: offerRows, error: offersError } = await supabase
    .from("offers")
    .select("*")
    .eq("product_id", row.id)
    .order("total_price_aed", { ascending: true });

  if (offersError || !offerRows || offerRows.length === 0) return null;

  const product = mapProductRow(row);
  const offers = (offerRows as OfferRow[])
    .map((offerRow) => mapOfferRow(offerRow, product))
    .sort((a, b) => a.basePriceAed + a.shippingAed - (b.basePriceAed + b.shippingAed));

  return {
    product,
    offers,
    fetchedAt: row.last_fetched_at,
    fresh: true,
  };
}

async function persistLiveResult(
  supabase: SupabaseClient,
  queryNormalized: string,
  parsed: ParsedLiveResult,
  fallbackProduct: Product,
): Promise<{ product: Product; offers: OfferWithStore[]; fetchedAt: string } | null> {
  const nowIso = new Date().toISOString();
  const slug = slugifyQuery(queryNormalized);
  const category = inferCategory(`${parsed.title} ${queryNormalized}`);

  const { data: productRowData, error: productError } = await supabase
    .from("products")
    .upsert(
      {
        query_normalized: queryNormalized,
        slug,
        title: parsed.title,
        image_url: parsed.imageUrl,
        category,
        last_fetched_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "query_normalized" },
    )
    .select()
    .single();

  if (productError || !productRowData) {
    console.error("[compare] failed to upsert product", productError?.message);
    return null;
  }

  const productRow = productRowData as ProductRow;

  const { error: deleteError } = await supabase
    .from("offers")
    .delete()
    .eq("product_id", productRow.id);
  if (deleteError) {
    console.error("[compare] failed to clear old offers", deleteError.message);
  }

  const offerInserts = parsed.offers.map((offer) => ({
    product_id: productRow.id,
    retailer_name: offer.retailerName,
    base_price_aed: offer.basePriceAed,
    shipping_aed: offer.shippingAed,
    total_price_aed: offer.totalPriceAed,
    condition: offer.condition,
    warranty_type: "Check Retailer" satisfies WarrantyType,
    in_stock: true,
    product_url: offer.productUrl,
    trustpilot_search_url: offer.trustpilotSearchUrl,
    fetched_at: nowIso,
  }));

  const { data: insertedRows, error: insertError } = await supabase
    .from("offers")
    .insert(offerInserts)
    .select();

  if (insertError || !insertedRows || insertedRows.length === 0) {
    console.error("[compare] failed to insert offers", insertError?.message);
    return null;
  }

  const product = mapProductRow(productRow);
  const offers = (insertedRows as OfferRow[])
    .map((offerRow) => mapOfferRow(offerRow, product))
    .sort((a, b) => a.basePriceAed + a.shippingAed - (b.basePriceAed + b.shippingAed));

  return {
    product: product ?? fallbackProduct,
    offers,
    fetchedAt: productRow.last_fetched_at || nowIso,
  };
}

/* -------------------------------------------------------------------------- */
/*  fallback                                                                  */
/* -------------------------------------------------------------------------- */

export function buildFallbackResponse(
  query: string,
  queryNormalized: string,
  message: string,
): CompareResponse {
  // Only return a sample product on an exact slug/name match. Returning a
  // loosely related model here would make /product/[slug] show a different
  // product than the URL the visitor clicked.
  const querySlug = slugifyQuery(query);
  const exact = productViews.find((product) => product.slug === querySlug);

  if (!exact) {
    return {
      source: "fallback",
      isFallback: true,
      query,
      queryNormalized,
      product: null,
      offers: [],
      fetchedAt: null,
      message,
    };
  }

  const { offers, ...product } = exact;
  return {
    source: "fallback",
    isFallback: true,
    query,
    queryNormalized,
    product,
    offers,
    fetchedAt: null,
    message,
  };
}

/* -------------------------------------------------------------------------- */
/*  main entry point                                                          */
/* -------------------------------------------------------------------------- */

export async function getComparison(rawQuery: string): Promise<CompareResponse> {
  const query = rawQuery.trim().replace(/\s+/g, " ");
  const queryNormalized = normalizeQuery(query);

  if (!queryNormalized) {
    return {
      source: "fallback",
      isFallback: true,
      query,
      queryNormalized,
      product: null,
      offers: [],
      fetchedAt: null,
      message: "Enter a product name or model number to compare UAE prices.",
    };
  }

  const supabase = getSupabaseServerClient();
  const fallbackReasons: string[] = [];

  /* Step A — 6-hour cache ------------------------------------------------- */
  if (supabase) {
    try {
      const cached = await readSupabaseCache(supabase, queryNormalized);
      if (cached) {
        return {
          source: "cache",
          isFallback: false,
          query,
          queryNormalized,
          product: cached.product,
          offers: cached.offers,
          fetchedAt: cached.fetchedAt,
        };
      }
    } catch (error) {
      fallbackReasons.push(
        `Supabase cache check failed (${error instanceof Error ? error.message : "unknown error"})`,
      );
    }
  } else {
    const memory = readMemoryCache(queryNormalized);
    if (memory) {
      return {
        source: "cache",
        isFallback: false,
        query,
        queryNormalized,
        product: memory.product,
        offers: memory.offers,
        fetchedAt: memory.fetchedAt,
      };
    }
    fallbackReasons.push(
      "Supabase environment variables are not configured (using in-memory cache)",
    );
  }

  /* Step B — live UAE fetch ---------------------------------------------- */
  if (!process.env.SERPAPI_API_KEY) {
    fallbackReasons.push("SERPAPI_API_KEY is not configured");
    return buildFallbackResponse(
      query,
      queryNormalized,
      `${fallbackReasons.join("; ")}. Showing sample data instead.`,
    );
  }

  let parsed: ParsedLiveResult;
  try {
    parsed = await fetchLiveUaePrices(query);
  } catch (error) {
    fallbackReasons.push(
      `Live UAE price fetch failed (${error instanceof Error ? error.message : "unknown error"})`,
    );
    return buildFallbackResponse(
      query,
      queryNormalized,
      `${fallbackReasons.join("; ")}. Showing sample data instead.`,
    );
  }

  if (parsed.offers.length === 0) {
    fallbackReasons.push("No live UAE offers were returned");
    return buildFallbackResponse(
      query,
      queryNormalized,
      `${fallbackReasons.join("; ")}. Showing sample data instead.`,
    );
  }

  const fetchedAt = new Date().toISOString();
  const slug = slugifyQuery(queryNormalized);
  const category = inferCategory(`${parsed.title} ${queryNormalized}`);
  const draftProduct: Product = {
    id: `live-${slug}`,
    slug,
    name: parsed.title,
    exactModelNumber: "See retailer listing",
    gtinBarcode: "Not listed",
    brand: inferBrand(parsed.title, queryNormalized),
    category,
    icon: inferIcon(`${parsed.title} ${queryNormalized}`, category),
    specs: [],
    blurb:
      "Live UAE offers aggregated from Google Shopping. Confirm the exact variant (storage, colour, region) and current stock on the retailer's page before buying.",
    rating: 0,
    reviewCount: 0,
    trending: false,
    imageUrl: parsed.imageUrl ?? undefined,
    isLive: true,
  };

  if (supabase) {
    try {
      const persisted = await persistLiveResult(
        supabase,
        queryNormalized,
        parsed,
        draftProduct,
      );
      if (persisted) {
        writeMemoryCache(queryNormalized, {
          product: persisted.product,
          offers: persisted.offers,
          fetchedAt: persisted.fetchedAt,
          storedAt: Date.now(),
        });
        return {
          source: "live",
          isFallback: false,
          query,
          queryNormalized,
          product: persisted.product,
          offers: persisted.offers,
          fetchedAt: persisted.fetchedAt,
        };
      }
      fallbackReasons.push("Live results could not be cached in Supabase");
    } catch (error) {
      fallbackReasons.push(
        `Live cache write failed (${error instanceof Error ? error.message : "unknown error"})`,
      );
    }
  }

  const offers = parsed.offers.map((offer, index) =>
    mapParsedOfferToView(offer, draftProduct, index),
  );
  offers.sort(
    (a, b) => a.basePriceAed + a.shippingAed - (b.basePriceAed + b.shippingAed),
  );

  writeMemoryCache(queryNormalized, {
    product: draftProduct,
    offers,
    fetchedAt,
    storedAt: Date.now(),
  });

  return {
    source: "live",
    isFallback: false,
    query,
    queryNormalized,
    product: draftProduct,
    offers,
    fetchedAt,
  };
}
