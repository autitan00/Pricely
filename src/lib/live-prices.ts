import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import {
  buildRetailerSearchUrl,
  normalizeHttpUrl,
  wrapAffiliateUrl,
} from "@/lib/affiliates/wrapLink";
import { mockStores, productViews, storeMap } from "@/lib/mock-data";
import { selectProductImages } from "@/lib/product-images";
import { resolveSearchQuery } from "@/lib/product-url";
import {
  PRICE_CACHE_TTL_HOURS,
  PRICE_CACHE_TTL_MS,
  SERPAPI_MAX_STORE_PAGES,
} from "@/lib/price-config";
import { getSupabaseServerClient } from "@/lib/supabase/server";
import type {
  Category,
  CompareResponse,
  Condition,
  OfferLinkType,
  OfferWithStore,
  PriceChangeSummary,
  PriceHistorySnapshot,
  Product,
  ProductIcon,
  ProductWithOffers,
  ShopTrustRecord,
  Store,
  StoreType,
  WarrantyType,
} from "@/types/pricely";

/**
 * Automated live UAE price engine.
 *
 *   1. Look up the normalized query in Supabase (`products` + `offers`).
 *      Results younger than `PRICE_CACHE_TTL_HOURS` (default 12) are returned
 *      immediately as `cache`; older rows are refreshed on demand.
 *   2. Fetch the exact product via a two-step SerpApi pipeline:
 *        google_shopping → select the closest match carrying an
 *        `immersive_product_page_token` → google_immersive_product
 *        (`more_stores=true`) for that exact product's UAE store offers.
 *      Every store offer keeps name / base price / shipping / total / link from
 *      the same store object, and only direct merchant product URLs are kept.
 *   3. Persist the product, replace its offers, record a `price_history`
 *      snapshot and return the result as `live`.
 *   4. Any missing configuration, upstream error or empty result set falls
 *      back to the bundled sample catalogue with `isFallback: true`.
 */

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

const TRACKING_PARAMS = /^(utm_.*|gclid|fbclid|msclkid|ref|ref_|tag|th|psc)$/i;

/**
 * Stable identity for a store product URL: lowercased host, no fragment, no
 * tracking query params and no trailing slash. Used to dedupe the same offer
 * when it appears on more than one store page.
 */
export function normalizeStoreUrl(value: string): string {
  const clean = normalizeHttpUrl(value) ?? value.trim();
  try {
    const parsed = new URL(clean);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
    const params = new URLSearchParams();
    for (const [key, val] of parsed.searchParams.entries()) {
      if (TRACKING_PARAMS.test(key)) continue;
      params.append(key, val);
    }
    const query = params.toString();
    const path = parsed.pathname.replace(/\/+$/, "") || "/";
    return `${host}${path}${query ? `?${query}` : ""}`;
  } catch {
    return clean.toLowerCase().replace(/\/+$/, "");
  }
}

function storeOfferKey(retailerName: string, url: string): string {
  return `${retailerName.trim().toLowerCase()}|${normalizeStoreUrl(url)}`;
}

/** Merge offer lists, keeping the lowest total per retailer + normalized URL. */
export function mergeLiveOffers(
  existing: ParsedLiveOffer[],
  incoming: ParsedLiveOffer[],
): ParsedLiveOffer[] {
  const merged = new Map<string, ParsedLiveOffer>();
  for (const offer of [...existing, ...incoming]) {
    const key = storeOfferKey(offer.retailerName, offer.productUrl);
    const current = merged.get(key);
    if (!current || offer.totalPriceAed < current.totalPriceAed) {
      merged.set(key, offer);
    }
  }
  return Array.from(merged.values()).sort(
    (a, b) => a.totalPriceAed - b.totalPriceAed,
  );
}

/* -------------------------------------------------------------------------- */
/*  inference helpers                                                         */
/* -------------------------------------------------------------------------- */

const CATEGORY_VALUES: Category[] = [
  "Beauty & Perfumes",
  "Fashion & Shoes",
  "Phones & Tech",
  "Laptops & PC Parts",
  "Home & Kitchen",
  "Watches & Jewelry",
  "Baby & Toys",
  "Sports & Outdoor",
  "Books",
  "Health & Grocery",
];

function isCategory(value: string | null | undefined): value is Category {
  return Boolean(value) && CATEGORY_VALUES.includes(value as Category);
}

function inferCategory(text: string): Category {
  if (/\b(perfume|parfum|eau de|edp|edt|cologne|fragrance|serum|moisturi[sz]er|lipstick|makeup|mascara|foundation|shampoo|skincare|cosmetic|beauty)\b/i.test(text))
    return "Beauty & Perfumes";
  if (/\b(sneaker|running shoes|trainer|footwear|shoe|shoes|boots|sandals|heels|dress|shirt|t-?shirt|jeans|hoodie|jacket|handbag|clothing|apparel)\b/i.test(text))
    return "Fashion & Shoes";
  if (/\b(smartwatch|apple watch|galaxy watch|watch|jewel(?:le)?ry|necklace|bracelet|earrings|ring)\b/i.test(text))
    return "Watches & Jewelry";
  if (/\b(laptop|macbook|notebook|chromebook|xps|thinkpad|ideapad|surface|monitor|keyboard|rtx|gtx|ssd|ram|pc parts?)\b/i.test(text))
    return "Laptops & PC Parts";
  if (/\b(air ?fryer|fryer|blender|kettle|toaster|cookware|kitchen|mattress|sofa|furniture|vacuum|pillow|bed frame|home decor)\b/i.test(text))
    return "Home & Kitchen";
  if (/\b(baby|diaper|pampers|stroller|toy|toys|lego|puzzle|kids|infant)\b/i.test(text))
    return "Baby & Toys";
  if (/\b(dumbbell|dumbbells|fitness|yoga|gym|sports?|outdoor|cycling|bicycle|tent|football|basketball)\b/i.test(text))
    return "Sports & Outdoor";
  if (/\b(book|books|paperback|hardcover|novel|isbn|kindle)\b/i.test(text))
    return "Books";
  if (/\b(whey|protein|vitamin|supplement|grocery|groceries|coffee|tea|snack|nutrition)\b/i.test(text))
    return "Health & Grocery";
  if (/\b(headphone|headphones|earbud|earbuds|airpods|speaker|soundbar|audio|wh-?1000|momentum|buds|iphone|galaxy s|pixel|smartphone|phone|redmi|xiaomi|tablet|ipad)\b/i.test(text))
    return "Phones & Tech";
  return "Phones & Tech";
}

function inferIcon(text: string, category: Category): ProductIcon {
  switch (category) {
    case "Beauty & Perfumes":
      return "beauty";
    case "Fashion & Shoes":
      return "fashion";
    case "Watches & Jewelry":
      return "watch";
    case "Laptops & PC Parts":
      return "laptop";
    case "Home & Kitchen":
      return "home";
    case "Baby & Toys":
      return "baby";
    case "Sports & Outdoor":
      return "sports";
    case "Books":
      return "book";
    case "Health & Grocery":
      return "grocery";
    case "Phones & Tech":
      if (/headphone|earbud|airpods|speaker|audio/i.test(text)) return "headphones";
      return "smartphone";
  }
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
  /** Multiple candidate photos, ordered by SerpApi (canonical shot first). */
  thumbnails?: string[];
  second_hand_condition?: string;
  condition?: string;
  /** SerpApi product grouping fields — used to keep one exact product family. */
  product_id?: string;
  immersive_product_page_token?: string;
}

interface RawImmersiveStore {
  name?: string;
  link?: string;
  price?: string;
  extracted_price?: number | string;
  shipping?: string;
  shipping_extracted?: number | string;
  extracted_total?: number | string;
}

interface RawImmersiveProductResults {
  title?: string;
  image?: string;
  thumbnail?: string;
  /** Merchant media first, Google thumbnails after. Often 1500px+ originals. */
  thumbnails?: string[];
  stores?: RawImmersiveStore[];
  /** Present when SerpApi has another page of store offers for this product. */
  stores_next_page_token?: string;
}

interface SerpApiSearchPayload {
  error?: string;
  shopping_results?: RawShoppingResult[];
}

interface SerpApiImmersivePayload {
  error?: string;
  product_results?: RawImmersiveProductResults;
}

export interface ParsedLiveOffer {
  retailerName: string;
  basePriceAed: number;
  shippingAed: number;
  totalPriceAed: number;
  condition: Condition;
  productUrl: string;
  linkType: OfferLinkType;
  trustpilotSearchUrl: string;
}

export interface ParsedLiveResult {
  title: string;
  imageUrl: string | null;
  /** Up to six validated real photos for the product gallery, best first. */
  images?: string[];
  offers: ParsedLiveOffer[];
  /** Token used to fetch the exact product's stores, when one was available. */
  productToken: string | null;
  /** Number of distinct store offers returned across all fetched pages. */
  totalStores?: number;
  /** True when SerpApi still had store pages beyond the configured limit. */
  hasMoreStores?: boolean;
  /** Pages of store offers that were combined (1 when only the first page). */
  pagesFetched?: number;
  /** Token for the next page of store offers, when one remains. */
  nextPageToken?: string | null;
}

function extractPrice(item: { extracted_price?: number | string; price?: string }): number | null {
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

function isGoogleHost(hostname: string): boolean {
  return (
    /(^|\.)google\.[a-z.]+$/i.test(hostname) ||
    /(^|\.)googleusercontent\.com$/i.test(hostname)
  );
}

const SEARCH_PAGE_PATH =
  /(?:^|\/)(?:search|catalogsearch|results|collections?|category|categories|s)(?:\/|$)/i;

function isMerchantSearchPage(parsed: URL): boolean {
  if (/^\/shopping/i.test(parsed.pathname)) return true;
  if (SEARCH_PAGE_PATH.test(parsed.pathname)) return true;
  const hasQueryKeyword = ["q", "k", "query", "search"].some((key) =>
    parsed.searchParams.has(key),
  );
  if (!hasQueryKeyword) return false;
  // A product detail path may legitimately carry a query string; only reject
  // keyword searches that are not anchored to a product page.
  const looksLikeProductPath =
    /(?:^|\/)(?:dp|gp\/product|p|product|products|item|prod)(?:\/|$)/i.test(
      parsed.pathname,
    );
  return !looksLikeProductPath;
}

/**
 * Accept only an HTTPS merchant product URL. Google Shopping redirect pages
 * and merchant search/category pages are rejected so a live offer never points
 * at a portal search page.
 */
function toDirectMerchantUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const normalized = normalizeHttpUrl(value);
  if (!normalized) return null;
  try {
    const parsed = new URL(normalized);
    if (isGoogleHost(parsed.hostname)) return null;
    if (isMerchantSearchPage(parsed)) return null;
    return normalized;
  } catch {
    return null;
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

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    // Keep size/volume/weight attributes matchable ("100ml" <-> "100 ml").
    .replace(/(\d+(?:\.\d+)?)(ml|l|kg|g|oz|lb|gb|tb|cm|mm|inch|inches|w|mah)\b/g, "$1 $2")
    .replace(/[^a-z0-9]+/g, " ")
    .split(" ")
    .filter((token) => token.length > 1 || /^\d+$/.test(token));
}

/**
 * Signals that keep us on a UAE product family instead of an imported
 * grey-market listing:
 *   - a token bonus (immersive lookup possible),
 *   - a penalty for global-only marketplaces (e.g. ebay, walmart),
 *   - a penalty for import-only titles (T-Mobile / AT&T / GSM-import units).
 */
const IMPORT_MARKETPLACE = /ebay|walmart|aliexpress|dhgate|wish|temu|shein/i;
const IMPORT_TITLE =
  /\b(t-?mobile|at&t|verizon|sprint|cdma|gsm[ -]?unlocked|global ready|us version|usa|import|international version)\b/i;

/** Rank shopping results by title/query token overlap. */
function titleMatchScore(title: string, query: string): number {
  const queryLower = query.trim().toLowerCase();
  const titleLower = title.trim().toLowerCase();
  if (!titleLower) return 0;

  let score = 0;
  if (titleLower === queryLower) score += 20;
  if (titleLower.includes(queryLower)) score += 8;

  const titleTokens = new Set(tokenize(titleLower));
  for (const token of tokenize(queryLower)) {
    if (titleTokens.has(token)) score += 2;
  }
  return score;
}

interface RankedShoppingResult {
  result: RawShoppingResult;
  token: string | null;
  index: number;
  score: number;
}

/**
 * Order shopping results by how well they match the query, preferring results
 * that carry an immersive token and look like genuine UAE retail products.
 */
export function rankShoppingResults(
  results: RawShoppingResult[],
  query: string,
): RankedShoppingResult[] {
  if (!Array.isArray(results) || results.length === 0) return [];

  return results
    .map((result, index) => {
      const title = typeof result.title === "string" ? result.title : "";
      const token = productGroupToken(result) || null;
      let score = titleMatchScore(title, query);
      if (token) score += 5;
      if (typeof result.source === "string" && IMPORT_MARKETPLACE.test(result.source))
        score -= 20;
      if (IMPORT_TITLE.test(title)) score -= 12;
      return { result, token, index, score };
    })
    .sort((a, b) => b.score - a.score || a.index - b.index);
}

/**
 * Pick the closest matching shopping result. Token-bearing, UAE-friendly
 * results are preferred because they allow the exact-product immersive lookup.
 */
export function selectClosestShoppingResult(
  results: RawShoppingResult[],
  query: string,
): { result: RawShoppingResult; token: string | null; score: number } | null {
  const best = rankShoppingResults(results, query)[0];
  if (!best) return null;
  return { result: best.result, token: best.token, score: best.score };
}

function pickDirectShoppingUrl(item: RawShoppingResult): string | null {
  const candidates = [item.direct_link, item.link, item.product_link];
  for (const candidate of candidates) {
    const url = toDirectMerchantUrl(candidate);
    if (url) return url;
  }
  return null;
}

function parseShoppingResults(
  results: RawShoppingResult[],
  query: string,
): ParsedLiveResult {
  const offers: ParsedLiveOffer[] = [];
  let title = "";
  const imageCandidates: string[] = [];
  const seen = new Set<string>();

  for (const item of scopeToProductGroup(results)) {
    if (!item || typeof item !== "object") continue;

    const basePriceAed = extractPrice(item);
    if (basePriceAed === null) continue;

    const url = pickDirectShoppingUrl(item);
    if (!url) continue;

    const retailerName =
      (typeof item.source === "string" && item.source.trim()) ||
      hostnameFallback(url);
    if (!retailerName) continue;

    const shippingAed = extractShipping(item.delivery);
    const totalPriceAed = round2(basePriceAed + shippingAed);
    const condition = normalizeCondition(
      item.second_hand_condition ?? item.condition,
    );
    const key = storeOfferKey(retailerName, url);
    if (seen.has(key)) continue;
    seen.add(key);

    if (!title && typeof item.title === "string" && item.title.trim()) {
      title = item.title.trim();
    }
    if (typeof item.image === "string") imageCandidates.push(item.image);
    if (Array.isArray(item.thumbnails)) imageCandidates.push(...item.thumbnails);
    if (typeof item.thumbnail === "string") imageCandidates.push(item.thumbnail);

    offers.push({
      retailerName,
      basePriceAed,
      shippingAed,
      totalPriceAed,
      condition,
      productUrl: url,
      linkType: "direct_product",
      trustpilotSearchUrl: buildTrustpilotSearchUrl(retailerName),
    });
  }

  offers.sort((a, b) => a.totalPriceAed - b.totalPriceAed);

  const images = selectProductImages(imageCandidates, 6);

  return {
    title: (title || humanizeQuery(query)).slice(0, 160),
    imageUrl: images[0] ?? null,
    images,
    offers,
    productToken: null,
    totalStores: offers.length,
    hasMoreStores: false,
    pagesFetched: 1,
  };
}

/**
 * Map `product_results.stores[]` from google_immersive_product. Every field is
 * read from the same store object so name, price, shipping, total and link can
 * never cross over between retailers.
 */
export function parseImmersiveProduct(
  payload: SerpApiImmersivePayload,
  query: string,
): ParsedLiveResult {
  const product = payload.product_results ?? {};
  const stores = Array.isArray(product.stores) ? product.stores : [];

  const offers: ParsedLiveOffer[] = [];
  const seen = new Set<string>();

  for (const store of stores) {
    if (!store || typeof store !== "object") continue;

    const retailerName =
      typeof store.name === "string" && store.name.trim()
        ? store.name.trim()
        : "";
    if (!retailerName) continue;

    const url = toDirectMerchantUrl(store.link);
    if (!url) continue;

    const basePriceAed = extractPrice(store);
    if (basePriceAed === null) continue;

    let shippingAed = 0;
    const rawShipping = store.shipping_extracted;
    if (
      rawShipping !== undefined &&
      rawShipping !== null &&
      String(rawShipping).trim() !== ""
    ) {
      shippingAed = Math.max(0, round2(toNumber(rawShipping)));
    } else if (typeof store.shipping === "string") {
      shippingAed = extractShipping(store.shipping);
    }

    const rawTotal = toNumber(store.extracted_total);
    const computedTotal = round2(basePriceAed + shippingAed);
    const totalPriceAed =
      rawTotal > 0 && rawTotal >= basePriceAed ? round2(rawTotal) : computedTotal;

    const key = storeOfferKey(retailerName, url);
    if (seen.has(key)) continue;
    seen.add(key);

    offers.push({
      retailerName,
      basePriceAed,
      shippingAed,
      totalPriceAed,
      condition: "New",
      productUrl: url,
      linkType: "direct_product",
      trustpilotSearchUrl: buildTrustpilotSearchUrl(retailerName),
    });
  }

  offers.sort((a, b) => a.totalPriceAed - b.totalPriceAed);

  // `product_results.thumbnails[]` leads with the merchant's own media, so
  // prefer it over the single `image`/`thumbnail` fields before ranking.
  const imageCandidates: unknown[] = [
    ...(Array.isArray(product.thumbnails) ? product.thumbnails : []),
    product.image,
    product.thumbnail,
  ];
  const images = selectProductImages(imageCandidates, 6);

  const nextPageToken =
    typeof product.stores_next_page_token === "string" &&
    product.stores_next_page_token.trim()
      ? product.stores_next_page_token.trim()
      : null;

  return {
    title: (
      (typeof product.title === "string" && product.title.trim()) ||
      humanizeQuery(query)
    ).slice(0, 160),
    imageUrl: images[0] ?? null,
    images,
    offers,
    productToken: null,
    nextPageToken,
  };
}

async function fetchSerpApiJson<T extends { error?: string }>(
  params: Record<string, string>,
): Promise<T> {
  const url = new URL(SERPAPI_ENDPOINT);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }

  const response = await fetch(url, {
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
    headers: { Accept: "application/json" },
  });

  if (!response.ok) {
    throw new Error(`SerpApi responded with HTTP ${response.status}`);
  }

  const payload = (await response.json()) as T;
  if (payload.error) {
    throw new Error(`SerpApi error: ${payload.error}`);
  }
  return payload;
}

export async function fetchLiveUaePrices(
  query: string,
): Promise<ParsedLiveResult> {
  const apiKey = process.env.SERPAPI_API_KEY;
  if (!apiKey) {
    throw new Error("SERPAPI_API_KEY is not configured");
  }

  /* Step 1 — Google Shopping search (UAE) -------------------------------- */
  const searchPayload = await fetchSerpApiJson<SerpApiSearchPayload>({
    engine: "google_shopping",
    q: query,
    gl: "ae",
    hl: "en",
    api_key: apiKey,
  });

  const results = Array.isArray(searchPayload.shopping_results)
    ? searchPayload.shopping_results
    : [];

  const ranked = rankShoppingResults(results, query);
  if (ranked.length === 0) {
    return {
      title: humanizeQuery(query),
      imageUrl: null,
      offers: [],
      productToken: null,
      totalStores: 0,
      hasMoreStores: false,
    };
  }

  /* Step 2 — exact product across UAE stores ------------------------------ *
   * Try the best-ranked distinct tokens (max 3). The first candidate that
   * resolves to a multi-store UAE product wins; otherwise keep the result
   * with the most offers. This avoids single-listing import products.       */
  const candidates: { result: RawShoppingResult; token: string }[] = [];
  const seenTokens = new Set<string>();
  for (const entry of ranked) {
    if (!entry.token || seenTokens.has(entry.token)) continue;
    seenTokens.add(entry.token);
    candidates.push({ result: entry.result, token: entry.token });
    if (candidates.length >= 3) break;
  }

  let best: ParsedLiveResult | null = null;
  const maxStorePages = SERPAPI_MAX_STORE_PAGES;
  for (const candidate of candidates) {
    try {
      /* Page 1 uses the shopping token; every later page needs BOTH
       * `page_token` (the original product token) and `next_page_token`. */
      let combined: ParsedLiveResult | null = null;
      let nextToken: string | null = null;
      let pagesFetched = 0;

      for (let page = 1; page <= maxStorePages; page += 1) {
        const params: Record<string, string> = {
          engine: "google_immersive_product",
          page_token: candidate.token,
          more_stores: "true",
          gl: "ae",
          hl: "en",
          api_key: apiKey,
        };
        if (page > 1 && nextToken) params.next_page_token = nextToken;

        let immersivePayload: SerpApiImmersivePayload;
        try {
          immersivePayload = await fetchSerpApiJson<SerpApiImmersivePayload>(params);
        } catch {
          // Keep whatever earlier pages returned; a failed later page is not fatal.
          break;
        }

        const parsedPage = parseImmersiveProduct(immersivePayload, query);
        pagesFetched = page;
        if (!combined) {
          combined = { ...parsedPage };
        } else {
          const base: ParsedLiveResult = combined;
          combined = {
            ...base,
            offers: mergeLiveOffers(base.offers, parsedPage.offers),
            imageUrl: base.imageUrl ?? parsedPage.imageUrl,
          };
        }

        nextToken = parsedPage.nextPageToken ?? null;
        if (!nextToken) break;
      }

      if (!combined) continue;

      const withTitle: ParsedLiveResult = {
        ...combined,
        title:
          combined.title === humanizeQuery(query) &&
          typeof candidate.result.title === "string" &&
          candidate.result.title.trim()
            ? candidate.result.title.trim().slice(0, 160)
            : combined.title,
        productToken: candidate.token,
        totalStores: combined.offers.length,
        hasMoreStores: Boolean(nextToken),
        pagesFetched,
        nextPageToken: nextToken,
      };

      if (!best || withTitle.offers.length > best.offers.length) {
        best = withTitle;
      }
      if (withTitle.offers.length >= 2) break;
    } catch {
      // Try the next candidate; the single-step fallback covers total failure.
    }
  }

  if (best && best.offers.length > 0) {
    return best;
  }

  /* Single-step fallback only when no usable immersive token exists ------- */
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
  /** Optional gallery column; older rows/projects may not have it yet. */
  image_urls?: string[] | null;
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
  link_type?: string | null;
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
      "Live UAE offers aggregated from Google Shopping. Confirm the exact variant (size, volume, colour or model) and current stock on the retailer's page before buying.",
    rating: 0,
    reviewCount: 0,
    trending: false,
    imageUrl: row.image_url ?? undefined,
    images: selectProductImages(
      [
        ...(Array.isArray(row.image_urls) ? row.image_urls : []),
        row.image_url,
      ],
      6,
    ),
    isLive: true,
  };
}

function mapOfferRow(row: OfferRow, product: Product): OfferWithStore {
  const retailerName = row.retailer_name;
  const basePriceAed = round2(toNumber(row.base_price_aed));
  const shippingAed = round2(toNumber(row.shipping_aed));
  const rawTotal = round2(toNumber(row.total_price_aed));
  const totalPriceAed = rawTotal > 0 ? rawTotal : round2(basePriceAed + shippingAed);
  const rawProductUrl = typeof row.product_url === "string" ? row.product_url.trim() : "";
  const wrappedUrl = wrapAffiliateUrl(rawProductUrl, retailerName);
  const trustpilotSearchUrl =
    row.trustpilot_search_url || buildTrustpilotSearchUrl(retailerName);
  const store = resolveStore(retailerName, rawProductUrl);
  const linkType: OfferLinkType =
    row.link_type !== "search_fallback" && wrappedUrl
      ? "direct_product"
      : "search_fallback";
  const isSearchLink = linkType !== "direct_product";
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
    totalPriceAed,
    vatIncluded: true,
    warrantyType: normalizeWarranty(row.warranty_type),
    inStock: row.in_stock !== false,
    lastVerifiedAt: row.fetched_at,
    affiliateUrl,
    isSearchLink,
    linkType,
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
  const linkType: OfferLinkType =
    parsed.linkType === "direct_product" && wrappedUrl
      ? "direct_product"
      : "search_fallback";
  const isSearchLink = linkType !== "direct_product";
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
    totalPriceAed: parsed.totalPriceAed,
    vatIncluded: true,
    warrantyType: "Check Retailer",
    inStock: true,
    lastVerifiedAt: new Date().toISOString(),
    affiliateUrl,
    isSearchLink,
    linkType,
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
  if (Date.now() - entry.storedAt > PRICE_CACHE_TTL_MS) {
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

interface PriceHistoryRow {
  lowest_total_aed: number | string;
  lowest_retailer: string;
  offer_count: number | string;
  recorded_at: string;
}

function mapPriceHistoryRow(row: PriceHistoryRow): PriceHistorySnapshot {
  return {
    recordedAt: row.recorded_at,
    lowestTotalAed: round2(toNumber(row.lowest_total_aed)),
    lowestRetailer: row.lowest_retailer ?? "Retailer",
    offerCount: Math.max(0, Math.trunc(toNumber(row.offer_count))),
  };
}

/** Real recorded snapshots, oldest first (capped for the chart). */
export async function readPriceHistory(
  supabase: SupabaseClient,
  productId: string,
  limit = 30,
): Promise<PriceHistorySnapshot[]> {
  try {
    const { data, error } = await supabase
      .from("price_history")
      .select("lowest_total_aed, lowest_retailer, offer_count, recorded_at")
      .eq("product_id", productId)
      .order("recorded_at", { ascending: false })
      .limit(limit);

    if (error || !data) return [];
    return (data as PriceHistoryRow[]).reverse().map(mapPriceHistoryRow);
  } catch {
    return [];
  }
}

/** Compare the two most recent real snapshots. */
export function computePriceChange(
  history: PriceHistorySnapshot[],
): PriceChangeSummary | null {
  if (history.length < 2) return null;
  const previous = history[history.length - 2];
  const latest = history[history.length - 1];
  const delta = round2(latest.lowestTotalAed - previous.lowestTotalAed);
  if (Math.abs(delta) < 0.01) return null;
  return {
    previousLowestAed: previous.lowestTotalAed,
    currentLowestAed: latest.lowestTotalAed,
    deltaAed: delta,
    direction: delta < 0 ? "dropped" : "rose",
    previousRecordedAt: previous.recordedAt,
    currentRecordedAt: latest.recordedAt,
    retailer: latest.lowestRetailer,
  };
}

interface CachedResult {
  product: Product;
  offers: OfferWithStore[];
  fetchedAt: string;
  fresh: boolean;
  history: PriceHistorySnapshot[];
  priceChange: PriceChangeSummary | null;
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

  const { data: offerRows, error: offersError } = await supabase
    .from("offers")
    .select("*")
    .eq("product_id", row.id)
    .order("total_price_aed", { ascending: true });

  if (offersError || !offerRows || offerRows.length === 0) return null;

  const product = mapProductRow(row);
  const offers = (offerRows as OfferRow[])
    .map((offerRow) => mapOfferRow(offerRow, product))
    .sort(
      (a, b) =>
        (a.totalPriceAed ?? a.basePriceAed + a.shippingAed) -
        (b.totalPriceAed ?? b.basePriceAed + b.shippingAed),
    );
  const history = await readPriceHistory(supabase, row.id);

  return {
    product,
    offers,
    fetchedAt: row.last_fetched_at,
    fresh: Date.now() - fetchedMs <= PRICE_CACHE_TTL_MS,
    history,
    priceChange: computePriceChange(history),
  };
}

interface PersistedLiveResult {
  product: Product;
  offers: OfferWithStore[];
  fetchedAt: string;
  history: PriceHistorySnapshot[];
  priceChange: PriceChangeSummary | null;
}

/**
 * Persist a fresh live fetch: replace offers, stamp `last_fetched_at` and
 * append a real `price_history` snapshot. Missing `price_history` tables are
 * tolerated so the price engine keeps working before the migration is applied.
 */
async function persistLiveResult(
  supabase: SupabaseClient,
  queryNormalized: string,
  parsed: ParsedLiveResult,
  fallbackProduct: Product,
): Promise<PersistedLiveResult | null> {
  const nowIso = new Date().toISOString();
  const slug = slugifyQuery(queryNormalized);
  const category = inferCategory(`${parsed.title} ${queryNormalized}`);

  const basePayload = {
    query_normalized: queryNormalized,
    slug,
    title: parsed.title,
    image_url: parsed.imageUrl,
    category,
    last_fetched_at: nowIso,
    updated_at: nowIso,
  };
  const gallery = selectProductImages(parsed.images ?? [], 6);

  // `image_urls` is an optional gallery column. Projects that have not run the
  // migration yet must keep working, so retry without it when Postgres rejects
  // the unknown column.
  let upsert = await supabase
    .from("products")
    .upsert(
      (gallery.length > 0
        ? { ...basePayload, image_urls: gallery }
        : basePayload) as typeof basePayload,
      { onConflict: "query_normalized" },
    )
    .select()
    .single();

  if ((upsert.error || !upsert.data) && gallery.length > 0) {
    upsert = await supabase
      .from("products")
      .upsert(basePayload, { onConflict: "query_normalized" })
      .select()
      .single();
  }

  const { data: productRowData, error: productError } = upsert;

  if (productError || !productRowData) {
    console.error("[compare] failed to upsert product", productError?.message);
    return null;
  }

  const productRow = productRowData as ProductRow;

  const lowest = parsed.offers.reduce<ParsedLiveOffer | null>((best, offer) => {
    if (!best) return offer;
    return offer.totalPriceAed < best.totalPriceAed ? offer : best;
  }, null);

  const { data: previousHistoryRow } = await supabase
    .from("price_history")
    .select("lowest_total_aed, lowest_retailer, recorded_at")
    .eq("product_id", productRow.id)
    .order("recorded_at", { ascending: false })
    .limit(1)
    .maybeSingle();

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
    link_type: offer.linkType,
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

  if (lowest) {
    const { error: historyError } = await supabase.from("price_history").insert({
      product_id: productRow.id,
      lowest_total_aed: lowest.totalPriceAed,
      lowest_retailer: lowest.retailerName,
      offer_count: parsed.offers.length,
      recorded_at: nowIso,
    });
    if (historyError) {
      console.error("[compare] failed to record price history", historyError.message);
    }
  }

  const product = mapProductRow(productRow);
  const offers = (insertedRows as OfferRow[])
    .map((offerRow) => mapOfferRow(offerRow, product))
    .sort(
      (a, b) =>
        (a.totalPriceAed ?? a.basePriceAed + a.shippingAed) -
        (b.totalPriceAed ?? b.basePriceAed + b.shippingAed),
    );

  let history = await readPriceHistory(supabase, productRow.id);
  if (history.length === 0 && lowest) {
    history = [
      {
        recordedAt: nowIso,
        lowestTotalAed: lowest.totalPriceAed,
        lowestRetailer: lowest.retailerName,
        offerCount: parsed.offers.length,
      },
    ];
  }

  let priceChange = computePriceChange(history);
  if (!priceChange && previousHistoryRow && lowest) {
    const previousSnapshot = mapPriceHistoryRow(
      previousHistoryRow as PriceHistoryRow,
    );
    const delta = round2(lowest.totalPriceAed - previousSnapshot.lowestTotalAed);
    if (Math.abs(delta) >= 0.01) {
      priceChange = {
        previousLowestAed: previousSnapshot.lowestTotalAed,
        currentLowestAed: lowest.totalPriceAed,
        deltaAed: delta,
        direction: delta < 0 ? "dropped" : "rose",
        previousRecordedAt: previousSnapshot.recordedAt,
        currentRecordedAt: nowIso,
        retailer: lowest.retailerName,
      };
    }
  }

  return {
    product: product ?? fallbackProduct,
    offers,
    fetchedAt: productRow.last_fetched_at || nowIso,
    history,
    priceChange,
  };
}

/* -------------------------------------------------------------------------- */
/*  scheduled refresh                                                         */
/* -------------------------------------------------------------------------- */

export interface ProductRefreshChange {
  productId: string;
  slug: string;
  title: string;
  previousLowestAed: number;
  currentLowestAed: number;
  deltaAed: number;
  direction: "dropped" | "rose";
  retailer: string;
  recordedAt: string;
}

export interface RefreshSummary {
  refreshed: number;
  unchanged: number;
  failed: number;
  changes: ProductRefreshChange[];
}

/**
 * Refresh the oldest stale tracked products. Used by the secured cron route.
 * The caller supplies the Supabase service-role client and the batch size.
 */
export async function refreshStaleProducts(
  supabase: SupabaseClient,
  limit = 2,
): Promise<RefreshSummary> {
  const batchSize = Math.min(3, Math.max(1, Math.trunc(limit) || 2));
  const cutoff = new Date(Date.now() - PRICE_CACHE_TTL_MS).toISOString();

  const { data, error } = await supabase
    .from("products")
    .select("*")
    .lt("last_fetched_at", cutoff)
    .order("last_fetched_at", { ascending: true })
    .limit(batchSize);

  if (error) {
    throw new Error(`Could not load stale products: ${error.message}`);
  }

  const rows = (data ?? []) as ProductRow[];
  let refreshed = 0;
  let unchanged = 0;
  let failed = 0;
  const changes: ProductRefreshChange[] = [];

  for (const row of rows) {
    try {
      const parsed = await fetchLiveUaePrices(
        row.query_normalized || row.title,
      );
      if (parsed.offers.length === 0) {
        throw new Error("No direct live offers returned");
      }
      const persisted = await persistLiveResult(
        supabase,
        row.query_normalized || row.title,
        parsed,
        mapProductRow(row),
      );
      if (!persisted) throw new Error("Could not persist live offers");

      refreshed += 1;
      if (persisted.priceChange) {
        changes.push({
          productId: row.id,
          slug: row.slug,
          title: row.title,
          previousLowestAed: persisted.priceChange.previousLowestAed,
          currentLowestAed: persisted.priceChange.currentLowestAed,
          deltaAed: persisted.priceChange.deltaAed,
          direction: persisted.priceChange.direction,
          retailer: persisted.priceChange.retailer,
          recordedAt: persisted.priceChange.currentRecordedAt,
        });
      } else {
        unchanged += 1;
      }
    } catch (refreshError) {
      failed += 1;
      console.error(
        `[cron] failed to refresh ${row.slug}`,
        refreshError instanceof Error ? refreshError.message : refreshError,
      );
    }
  }

  return { refreshed, unchanged, failed, changes };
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
      history: [],
      priceChange: null,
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
    history: [],
    priceChange: null,
  };
}

/**
 * Recently compared live products, newest first, with their cheapest offers.
 *
 * Uses the service-role client when configured, otherwise the public anon
 * client (RLS allows reads). Any missing env or query error returns `[]` so the
 * homepage can fall back to the clearly-labelled sample grid.
 */
export async function getRecentlyComparedLiveProducts(
  limit = 6,
): Promise<ProductWithOffers[]> {
  let client: SupabaseClient | null = getSupabaseServerClient();
  if (!client) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return [];
    client = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  try {
    const { data, error } = await client
      .from("products")
      .select(
        "id,slug,query_normalized,title,image_url,category,last_fetched_at,offers(id,product_id,retailer_name,base_price_aed,shipping_aed,total_price_aed,condition,warranty_type,in_stock,product_url,trustpilot_search_url,link_type,fetched_at)",
      )
      .order("last_fetched_at", { ascending: false })
      .limit(Math.max(1, Math.min(limit, 12)));

    if (error || !Array.isArray(data)) return [];

    return (data as unknown[])
      .map((raw) => {
        const row = raw as ProductRow & { offers?: unknown };
        const product = mapProductRow(row);
        const offerRows = Array.isArray(row.offers) ? row.offers : [];
        const offers = offerRows
          .map((offer) => mapOfferRow(offer as OfferRow, product))
          .sort(
            (a, b) =>
              (a.totalPriceAed ?? a.basePriceAed + a.shippingAed) -
              (b.totalPriceAed ?? b.basePriceAed + b.shippingAed),
          )
          .slice(0, 5);
        return { ...product, offers };
      })
      .filter((product) => product.offers.length > 0);
  } catch {
    return [];
  }
}

/* -------------------------------------------------------------------------- */
/*  main entry point                                                          */
/* -------------------------------------------------------------------------- */

export async function getComparison(rawQuery: string): Promise<CompareResponse> {
  const resolved = resolveSearchQuery(rawQuery);
  const query = resolved.trim().replace(/\s+/g, " ");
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
      history: [],
      priceChange: null,
    };
  }

  const supabase = getSupabaseServerClient();
  const fallbackReasons: string[] = [];
  let staleCache: CachedResult | null = null;

  /* Step A — configurable cache (auto-refreshes when stale) -------------- */
  if (supabase) {
    try {
      const cached = await readSupabaseCache(supabase, queryNormalized);
      if (cached?.fresh) {
        return {
          source: "cache",
          isFallback: false,
          query,
          queryNormalized,
          product: cached.product,
          offers: cached.offers,
          fetchedAt: cached.fetchedAt,
          history: cached.history,
          priceChange: cached.priceChange,
        };
      }
      if (cached) {
        staleCache = cached;
        fallbackReasons.push(
          `Cached prices are older than ${PRICE_CACHE_TTL_HOURS}h — refreshing live`,
        );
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
        history: [],
        priceChange: null,
      };
    }
    fallbackReasons.push(
      "Supabase environment variables are not configured (using in-memory cache)",
    );
  }

  /* Last-known cache is better than pretending live data disappeared. */
  const staleCacheResponse = (reason: string): CompareResponse | null => {
    if (!staleCache) return null;
    return {
      source: "cache",
      isFallback: false,
      query,
      queryNormalized,
      product: staleCache.product,
      offers: staleCache.offers,
      fetchedAt: staleCache.fetchedAt,
      history: staleCache.history,
      priceChange: staleCache.priceChange,
      message: `${reason}. Showing the last successfully synced prices.`,
    };
  };

  /* Step B — live UAE fetch ---------------------------------------------- */
  if (!process.env.SERPAPI_API_KEY) {
    fallbackReasons.push("SERPAPI_API_KEY is not configured");
    const stale = staleCacheResponse(fallbackReasons.join("; "));
    if (stale) return stale;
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
    const stale = staleCacheResponse(fallbackReasons.join("; "));
    if (stale) return stale;
    return buildFallbackResponse(
      query,
      queryNormalized,
      `${fallbackReasons.join("; ")}. Showing sample data instead.`,
    );
  }

  if (parsed.offers.length === 0) {
    fallbackReasons.push("No live UAE offers were returned");
    const stale = staleCacheResponse(fallbackReasons.join("; "));
    if (stale) return stale;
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
      "Live UAE offers aggregated from Google Shopping. Confirm the exact variant (size, volume, colour or model) and current stock on the retailer's page before buying.",
    rating: 0,
    reviewCount: 0,
    trending: false,
    imageUrl: parsed.imageUrl ?? undefined,
    images: selectProductImages(parsed.images ?? [], 6),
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
          history: persisted.history,
          priceChange: persisted.priceChange,
          totalStores: persisted.offers.length,
          hasMoreStores: parsed.hasMoreStores,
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
    (a, b) =>
      (a.totalPriceAed ?? a.basePriceAed + a.shippingAed) -
      (b.totalPriceAed ?? b.basePriceAed + b.shippingAed),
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
    history: [],
    priceChange: null,
    totalStores: offers.length,
    hasMoreStores: parsed.hasMoreStores,
  };
}
