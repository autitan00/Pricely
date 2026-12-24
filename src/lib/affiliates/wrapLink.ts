/**
 * Single outbound-link wrapper for every "View Deal" / retailer link.
 *
 * It validates every destination before returning it, builds safe retailer
 * search URLs for sample offers, and (when affiliate accounts are approved)
 * adds tracking tags without changing any UI code.
 */

/** True only for a well-formed, absolute https URL with a real host. */
export function isValidHttpUrl(value: string | null | undefined): boolean {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed || trimmed === "#" || /^about:/i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return false;
    // Reserved documentation/placeholder domains never resolve.
    if (parsed.hostname === "example.com" || parsed.hostname.endsWith(".example")) {
      return false;
    }
    if (parsed.hostname.endsWith(".invalid") || parsed.hostname.endsWith(".test")) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function normalizeHttpUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  let clean = value.trim();
  if (!clean) return null;
  if (/^http:\/\//i.test(clean)) clean = `https://${clean.slice(7)}`;
  if (!/^https:\/\//i.test(clean)) return null;
  if (!isValidHttpUrl(clean)) return null;
  // Keep already-valid https URLs byte-for-byte; never rewrite merchant URLs.
  return clean;
}

type SearchBuilder = {
  pattern: RegExp;
  /** Receives the raw product name and returns a fully-encoded URL. */
  build: (query: string) => string;
  /** Verified to respond (not 404) from this environment. */
  verified: boolean;
};

const enc = encodeURIComponent;

/** Jumbo 404s on very long queries, so drop spec details in brackets. */
function jumboQuery(query: string): string {
  return query.replace(/\s*\([^)]*\)/g, "").replace(/\s{2,}/g, " ").trim();
}

const SEARCH_BUILDERS: SearchBuilder[] = [
  {
    pattern: /amazon/i,
    build: (q) => `https://www.amazon.ae/s?k=${enc(q)}`,
    verified: true,
  },
  {
    pattern: /noon/i,
    build: (q) => `https://www.noon.com/uae-en/search?q=${enc(q)}`,
    verified: true,
  },
  {
    pattern: /sharaf/i,
    build: (q) => `https://www.sharafdg.com/catalogsearch/result/?q=${enc(q)}`,
    verified: false,
  },
  {
    pattern: /jumbo/i,
    build: (q) => `https://www.jumbo.ae/search/${enc(jumboQuery(q))}`,
    verified: true,
  },
  {
    pattern: /e-?max\b|emax/i,
    build: (q) => `https://www.emaxme.com/catalogsearch/result/?q=${enc(q)}`,
    verified: false,
  },
  {
    pattern: /carrefour/i,
    build: (q) => `https://www.carrefouruae.com/mafuae/en/search?query=${enc(q)}`,
    verified: true,
  },
  {
    pattern: /apple/i,
    build: (q) => `https://www.apple.com/ae/search?search=${enc(q)}`,
    verified: true,
  },
  {
    pattern: /microless/i,
    build: (q) => `https://www.microless.com/search/?q=${enc(q)}`,
    verified: false,
  },
];

export interface RetailerSearchUrl {
  href: string;
  /** "retailer" when the URL is on the retailer's own domain. */
  via: "retailer" | "google";
}

/**
 * Build a safe search URL for a retailer. Never returns a placeholder or a
 * relative link: unknown/placeholder retailers fall back to a Google Shopping
 * search for the retailer and product.
 */
export function buildRetailerSearchUrl(
  retailerName: string,
  productName: string,
  website?: string,
): RetailerSearchUrl {
  const productQuery = productName.trim().slice(0, 180);

  const match = SEARCH_BUILDERS.find((builder) => builder.pattern.test(retailerName));
  if (match) {
    return { href: match.build(productQuery), via: "retailer" };
  }

  let host: string | null = null;
  if (isValidHttpUrl(website)) {
    try {
      host = new URL(website as string).hostname.replace(/^www\./i, "");
    } catch {
      host = null;
    }
  }
  const googleQuery = encodeURIComponent(
    (host
      ? `site:${host} ${productName.trim()}`
      : `${productName.trim()} ${retailerName.trim()} UAE`
    ).slice(0, 200),
  );
  return {
    href: `https://www.google.com/search?tbm=shop&q=${googleQuery}`,
    via: "google",
  };
}

export function wrapAffiliateUrl(url: string, retailerName: string): string {
  const clean = normalizeHttpUrl(url);
  if (!clean) return "";

  const retailer = retailerName.trim().toLowerCase();
  const isAmazon = retailer.includes("amazon");

  // -------------------------------------------------------------------------
  // 1) Amazon.ae Associates — append the tracking tag to the product URL.
  // -------------------------------------------------------------------------
  // if (isAmazon && process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG) {
  //   const tagged = new URL(clean);
  //   tagged.searchParams.set("tag", process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG);
  //   return tagged.toString();
  // }

  // -------------------------------------------------------------------------
  // 2) ArabClicks — deep link through their redirect with our publisher id.
  //    Docs: https://arabclicks.com (deeplink builder)
  // -------------------------------------------------------------------------
  // if (process.env.NEXT_PUBLIC_ARABCLICKS_PUB_ID) {
  //   const params = new URLSearchParams({
  //     pid: process.env.NEXT_PUBLIC_ARABCLICKS_PUB_ID,
  //     url: clean,
  //   });
  //   return `https://go.arabclicks.com/redirect?${params.toString()}`;
  // }

  // -------------------------------------------------------------------------
  // 3) Awin — publisher deep link (awinmid + awinaffid + ued target URL).
  // -------------------------------------------------------------------------
  // if (process.env.NEXT_PUBLIC_AWIN_AFFID) {
  //   const params = new URLSearchParams({
  //     awinmid: process.env.NEXT_PUBLIC_AWIN_MERCHANT_ID ?? "",
  //     awinaffid: process.env.NEXT_PUBLIC_AWIN_AFFID,
  //     ued: encodeURIComponent(clean),
  //   });
  //   return `https://www.awin1.com/cread.php?${params.toString()}`;
  // }

  void isAmazon;
  return clean;
}
