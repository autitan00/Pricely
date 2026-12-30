/**
 * Product image selection.
 *
 * SerpApi returns images from two very different places:
 *
 *   1. `google_shopping` result thumbnails — usually Google's own
 *      `encrypted-tbn*.gstatic.com` proxy, roughly 527px square. Fine for
 *      catalogue cards, but never the sharpest available photo.
 *   2. `google_immersive_product` → `product_results.thumbnails[]` — the
 *      merchant's own media, which often includes a full-resolution original
 *      (e.g. a 1500x1500 `m.media-amazon.com` JPEG) followed by Google
 *      thumbnails.
 *
 * We never rewrite or "upgrade" third-party CDN URLs: a URL is only ever
 * accepted or rejected as-is. Rejecting unsafe/tiny sources and ranking the
 * remaining candidates gives cards a stable, sharp image and the product page a
 * real gallery without inventing assets.
 */

const MIN_URL_LENGTH = 12;
const MAX_URL_LENGTH = 2048;

/** Hosts that only ever serve Google Shopping thumbnails. */
const GOOGLE_THUMB_HOSTS = ["gstatic.com", "googleusercontent.com"];
/** SerpApi's own image redirector — valid, but a resized thumbnail. */
const SERPAPI_THUMB_HOSTS = ["serpapi.com"];

/** Path/filename fragments that almost always mean an icon or spacer. */
const TINY_IMAGE_HINTS = [
  "spacer",
  "pixel.gif",
  "blank.gif",
  "transparent.png",
  "1x1",
  "placeholder",
  "sprite",
  "favicon",
];

export type ProductImageSource = "merchant" | "google" | "serpapi";

export interface ProductImageCandidate {
  url: string;
  source: ProductImageSource;
  score: number;
}

function parseHttpsUrl(raw: unknown): URL | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (value.length < MIN_URL_LENGTH || value.length > MAX_URL_LENGTH) return null;
  if (!value.startsWith("https://")) return null;

  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  if (parsed.protocol !== "https:") return null;
  if (!parsed.hostname.includes(".")) return null;
  return parsed;
}

function hostMatches(hostname: string, domains: string[]): boolean {
  const host = hostname.toLowerCase();
  return domains.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function sourceForHost(hostname: string): ProductImageSource {
  if (hostMatches(hostname, GOOGLE_THUMB_HOSTS)) return "google";
  if (hostMatches(hostname, SERPAPI_THUMB_HOSTS)) return "serpapi";
  return "merchant";
}

/**
 * True only for real, secure product photo URLs. Rejects `http:`, `data:`,
 * SVGs, inline/spacer assets and obvious 1x1 tracking pixels. Never mutates the
 * URL.
 */
export function isUsableProductImageUrl(raw: unknown): boolean {
  const parsed = parseHttpsUrl(raw);
  if (!parsed) return false;

  const path = parsed.pathname.toLowerCase();
  if (path.endsWith(".svg") || path.endsWith(".gif")) return false;
  if (path.endsWith(".ico")) return false;

  const haystack = `${parsed.hostname}${parsed.pathname}`.toLowerCase();
  return !TINY_IMAGE_HINTS.some((hint) => haystack.includes(hint));
}

function scoreCandidate(url: string, index: number): ProductImageCandidate {
  const parsed = new URL(url);
  const source = sourceForHost(parsed.hostname);
  const path = parsed.pathname.toLowerCase();

  let score = source === "merchant" ? 30 : source === "google" ? 10 : 6;
  if (/\.(jpe?g|png|webp|avif)$/.test(path)) score += 3;
  // Earlier entries in SerpApi's `thumbnails[]` are the canonical product shot;
  // later ones drift into other merchants/lifestyle angles.
  score += Math.max(0, 4 - index);

  return { url, source, score };
}

/**
 * Validate, de-duplicate and rank candidate image URLs, best first.
 *
 * Merchant-original photos outrank Google/SerpApi thumbnails, and the original
 * order is preserved inside each tier (SerpApi lists the canonical shot first).
 */
export function selectProductImages(
  candidates: readonly unknown[],
  limit = 6,
): string[] {
  if (!Array.isArray(candidates) || candidates.length === 0) return [];

  const seen = new Set<string>();
  const scored: ProductImageCandidate[] = [];

  candidates.forEach((candidate, index) => {
    if (!isUsableProductImageUrl(candidate)) return;
    const url = (candidate as string).trim();
    const dedupeKey = url.split("#")[0];
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);
    scored.push(scoreCandidate(url, index));
  });

  const max = Math.max(1, Math.min(limit, 8));
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((candidate) => candidate.url);
}
