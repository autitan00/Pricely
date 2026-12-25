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

interface AmazonProgram {
  kind: "amazon";
  envVar: "AMAZON_AE_TAG";
  hostPattern: RegExp;
}

interface TemplateProgram {
  kind: "template";
  envVar: string;
  hostPattern: RegExp;
}

type AffiliateProgram = AmazonProgram | TemplateProgram;

/**
 * Config-driven affiliate registry. Each program only activates when its own
 * optional environment variable is set; otherwise the original URL is returned
 * byte-for-byte. We match on the destination host so unrelated URLs can never
 * be wrapped.
 */
const AFFILIATE_PROGRAMS: AffiliateProgram[] = [
  {
    kind: "amazon",
    envVar: "AMAZON_AE_TAG",
    hostPattern: /(^|\.)amazon\.ae$/i,
  },
  {
    kind: "template",
    envVar: "AFFILIATE_NOON_TEMPLATE",
    hostPattern: /(^|\.)noon\.com$/i,
  },
  {
    kind: "template",
    envVar: "AFFILIATE_JUMBO_TEMPLATE",
    hostPattern: /(^|\.)jumbo\.ae$/i,
  },
  {
    kind: "template",
    envVar: "AFFILIATE_SHARAFDG_TEMPLATE",
    hostPattern: /(^|\.)sharafdg\.com$/i,
  },
  {
    kind: "template",
    envVar: "AFFILIATE_CARREFOUR_TEMPLATE",
    hostPattern: /(^|\.)carrefouruae\.com$/i,
  },
  {
    kind: "template",
    envVar: "AFFILIATE_MICROLESS_TEMPLATE",
    hostPattern: /(^|\.)microless\.com$/i,
  },
];

const AMAZON_ASIN_PATH = /\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:\/|$)/i;

function readEnv(name: string): string {
  const value = process.env[name];
  return typeof value === "string" ? value.trim() : "";
}

/** True when the Amazon.ae Associate tag is configured (for disclosures). */
export function hasAmazonAssociateTag(): boolean {
  return readEnv("AMAZON_AE_TAG").length > 0;
}

/** Names of affiliate programs currently configured. Never returns values. */
export function activeAffiliatePrograms(): string[] {
  return AFFILIATE_PROGRAMS.filter((program) => readEnv(program.envVar).length > 0).map(
    (program) => program.kind === "amazon" ? "amazon.ae" : program.envVar,
  );
}

function wrapAmazonUrl(clean: string, tag: string): string {
  const encodedTag = encodeURIComponent(tag);
  try {
    const parsed = new URL(clean);
    const asinMatch = parsed.pathname.match(AMAZON_ASIN_PATH);
    if (asinMatch) {
      const asin = asinMatch[1].toUpperCase();
      return `https://www.amazon.ae/dp/${asin}/ref=nosim?tag=${encodedTag}`;
    }
    parsed.searchParams.set("tag", tag);
    return parsed.toString();
  } catch {
    return clean;
  }
}

function wrapTemplateUrl(clean: string, template: string): string {
  if (!/^https:\/\//i.test(template)) return clean;
  if (!template.includes("{url}")) return clean;
  return template.replaceAll("{url}", encodeURIComponent(clean));
}

/**
 * Wrap a validated direct product URL with the configured affiliate program.
 * Returns the original URL untouched when no program applies or its env var
 * is unset. Never accepts a redirect target from user input.
 */
export function wrapAffiliateUrl(url: string, retailerName: string): string {
  const clean = normalizeHttpUrl(url);
  if (!clean) return "";

  let host = "";
  try {
    host = new URL(clean).hostname;
  } catch {
    return clean;
  }

  const retailer = retailerName.trim().toLowerCase();

  const program = AFFILIATE_PROGRAMS.find((candidate) => {
    if (!candidate.hostPattern.test(host)) return false;
    // Amazon listings occasionally arrive via a non-amazon host; trust the host.
    return true;
  });
  if (!program) return clean;

  const value = readEnv(program.envVar);
  if (!value) return clean;

  if (program.kind === "amazon") {
    if (!/amazon/i.test(retailer) && !/amazon\.ae$/i.test(host)) return clean;
    return wrapAmazonUrl(clean, value);
  }
  return wrapTemplateUrl(clean, value);
}
