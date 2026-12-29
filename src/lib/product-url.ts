/**
 * Safe, pure-string parsing for the main search box.
 *
 * Accepts either a product / part query (model SKUs, capacities, hyphens) or a
 * pasted retailer product URL. Pasted URLs are NEVER fetched server-side — we
 * only read the URL string to suggest a readable product name, which avoids
 * any SSRF surface.
 */

export interface ParsedSearchInput {
  kind: "query" | "url";
  /** Effective query to send to the live price engine (empty when needsModel). */
  query: string;
  /** Original trimmed input. */
  raw: string;
  /** Hostname for pasted URLs. */
  host?: string;
  /** True when a URL was detected but no readable product name was present. */
  needsModel?: boolean;
  /** Explanation shown to the user when needsModel is true. */
  message?: string;
}

const SHORTENER_HOSTS = [
  "amzn.to",
  "amzn.eu",
  "bit.ly",
  "t.co",
  "tinyurl.com",
  "rb.gy",
  "shorturl.at",
  "ow.ly",
  "is.gd",
  "buff.ly",
  "cutt.ly",
  "s.id",
  "rebrand.ly",
  "lnkd.in",
];

const STOP_SEGMENTS = new Set([
  "dp",
  "p",
  "product",
  "products",
  "prod",
  "item",
  "items",
  "en",
  "ae",
  "en-ae",
  "en_ae",
  "uae-en",
  "gp",
  "ref",
  "refs",
  "catalog",
  "catalogue",
  "category",
  "categories",
  "shop",
  "store",
  "stores",
  "buy",
  "details",
  "detail",
  "s",
  "search",
  "results",
  "c",
  "m",
  "www",
  "mobile",
  "site",
  "home",
  "index",
  "new",
]);

const STOP_WORDS = new Set([
  "dp",
  "p",
  "pr",
  "buy",
  "shop",
  "product",
  "item",
  "ref",
  "refs",
  "utm",
  "www",
  "http",
  "https",
  "html",
  "htm",
  "php",
  "aspx",
]);

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** True when the raw input looks like a pasted web address. */
export function looksLikeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || /\s/.test(trimmed)) return false;
  if (/^https?:\/\//i.test(trimmed)) return true;
  // Bare host or host/path such as `amazon.ae/dp/B0...` or `www.noon.com/x`.
  return /^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:[/?#].*)?$/i.test(
    trimmed,
  );
}

function toUrl(value: string): URL | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  try {
    return new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
}

function isShortenerHost(host: string): boolean {
  return SHORTENER_HOSTS.some(
    (short) => host === short || host.endsWith(`.${short}`),
  );
}

/** Identifiers that carry no readable product words (ASINs, UUIDs, numeric IDs). */
function isOpaqueId(segment: string): boolean {
  const value = segment.trim();
  if (!value) return true;
  if (/^\d+$/.test(value)) return true;
  // Amazon ASINs are 10 characters beginning with B0.
  if (/^b0[a-z0-9]{8}$/i.test(value)) return true;
  if (/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value))
    return true;
  if (/^[0-9a-f]{16,}$/i.test(value)) return true;
  return false;
}

/** Turn a URL path segment such as `Apple-iPhone-16-128GB-Black` into words. */
function cleanSegment(segment: string): string {
  let value = safeDecode(segment);
  value = value.replace(/\.(?:html?|php|aspx?)$/i, "");
  value = value.replace(/[()[\]]/g, " ");
  value = value.replace(/[-_+/.,]+/g, " ");
  let words = value
    .split(/\s+/)
    .map((word) => word.trim())
    .filter(Boolean)
    .filter((word) => !STOP_WORDS.has(word.toLowerCase()));
  // Drop a trailing long numeric SKU appended to a slug (IKEA-style `...-12345678`).
  while (words.length > 1 && /^\d{4,}$/.test(words[words.length - 1])) {
    words = words.slice(0, -1);
  }
  return words.join(" ").replace(/\s+/g, " ").trim();
}

function readableNameFromUrl(url: URL): string | null {
  const segments = url.pathname
    .split("/")
    .map((segment) => segment.trim())
    .filter(Boolean);

  const candidates: string[] = [];
  for (const rawSegment of segments) {
    const lower = rawSegment.toLowerCase();
    if (STOP_SEGMENTS.has(lower)) continue;
    if (isOpaqueId(rawSegment)) continue;
    const cleaned = cleanSegment(rawSegment);
    if (!cleaned) continue;
    const letters = cleaned.replace(/[^a-z]/gi, "");
    if (letters.length < 3) continue;
    if (isOpaqueId(cleaned.replace(/\s+/g, ""))) continue;
    candidates.push(cleaned);
  }

  if (candidates.length === 0) return null;
  // The longest readable path segment is usually the product slug.
  const best = candidates.sort((a, b) => b.length - a.length)[0];
  return best.slice(0, 120).trim() || null;
}

/**
 * Parse a raw search-box value. Non-URL input is passed straight through so
 * model SKUs (`RTX 4070 12GB`, `i5-14600K`, `SN850X 2TB`) are never altered.
 */
export function parseSearchInput(rawValue: string): ParsedSearchInput {
  const raw = rawValue.trim();
  if (!raw) return { kind: "query", query: "", raw: "" };

  // Reject non-web schemes outright (javascript:, data:, file:, mailto:, …)
  // instead of treating them as a search phrase.
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw) && !/^https?:\/\//i.test(raw)) {
    return {
      kind: "url",
      query: "",
      raw,
      needsModel: true,
      message: "Only standard web links are supported. Enter the model name instead.",
    };
  }

  if (!looksLikeUrl(raw)) {
    return { kind: "query", query: raw, raw };
  }

  const url = toUrl(raw);
  if (!url) {
    return {
      kind: "url",
      query: "",
      raw,
      needsModel: true,
      message: "That link could not be read. Enter the model name instead.",
    };
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, "");

  if (isShortenerHost(host)) {
    return {
      kind: "url",
      query: "",
      raw,
      host,
      needsModel: true,
      message:
        "This short link has no readable product name in its path. Enter the model name instead.",
    };
  }

  const name = readableNameFromUrl(url);
  if (!name) {
    return {
      kind: "url",
      query: "",
      raw,
      host,
      needsModel: true,
      message:
        "This link has no readable product name in its address (for example, only an item ID). Enter the model name instead.",
    };
  }

  return { kind: "url", query: name, raw, host };
}

/** Effective query for server routes: extract a name from URLs, else raw. */
export function resolveSearchQuery(rawValue: string): string {
  const parsed = parseSearchInput(rawValue);
  if (parsed.kind === "url") return parsed.query;
  return parsed.query;
}
