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
  const active = AFFILIATE_PROGRAMS.filter(
    (program) => readEnv(program.envVar).length > 0,
  ).map((program) =>
    program.kind === "amazon" ? "amazon.ae" : program.envVar,
  );
  const templates = parseDomainTemplates();
  for (const domain of Object.keys(templates)) {
    if (!active.includes(domain)) active.push(domain);
  }
  if (readEnv("SOVRN_COMMERCE_KEY").length > 0) active.push("sovrn");
  if (readEnv("SKIMLINKS_ID").length > 0) active.push("skimlinks");
  return active;
}

interface DomainTemplate {
  domain: string;
  template: string;
}

function isUsableTemplate(template: string): boolean {
  if (!/^https:\/\//i.test(template)) return false;
  if (!template.includes("{url}")) return false;
  try {
    const parsed = new URL(template.replaceAll("{url}", "https%3A%2F%2Fexample.org"));
    if (parsed.protocol !== "https:") return false;
    if (!parsed.hostname || !parsed.hostname.includes(".")) return false;
    return true;
  } catch {
    return false;
  }
}

function normalizeDomainKey(value: string): string {
  return value.trim().toLowerCase().replace(/^www\./, "").replace(/\.$/, "");
}

function hostMatchesDomain(host: string, domain: string): boolean {
  const cleanHost = normalizeDomainKey(host);
  const cleanDomain = normalizeDomainKey(domain);
  if (!cleanDomain) return false;
  return cleanHost === cleanDomain || cleanHost.endsWith(`.${cleanDomain}`);
}

function parseDomainTemplates(): Record<string, string> {
  const raw = readEnv("AFFILIATE_DOMAIN_TEMPLATES_JSON");
  if (!raw) return {};
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return {};
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
  const valid: Record<string, string> = {};
  for (const [domain, template] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof template !== "string") continue;
    const cleanDomain = normalizeDomainKey(domain);
    if (!cleanDomain || /[/\s]/.test(cleanDomain) || !cleanDomain.includes(".")) continue;
    const cleanTemplate = template.trim();
    if (!isUsableTemplate(cleanTemplate)) continue;
    valid[cleanDomain] = cleanTemplate;
  }
  return valid;
}

function isExcludedDomain(host: string): boolean {
  const raw = readEnv("AFFILIATE_EXCLUDED_DOMAINS");
  if (!raw) return false;
  return raw
    .split(",")
    .map((entry) => normalizeDomainKey(entry))
    .filter(Boolean)
    .some((domain) => hostMatchesDomain(host, domain));
}

/** Longest matching configured domain template for a host, if any. */
function findDomainTemplate(host: string): DomainTemplate | null {
  const templates = parseDomainTemplates();
  const legacy: DomainTemplate[] = [
    { domain: "noon.com", template: readEnv("AFFILIATE_NOON_TEMPLATE") },
    { domain: "jumbo.ae", template: readEnv("AFFILIATE_JUMBO_TEMPLATE") },
    { domain: "sharafdg.com", template: readEnv("AFFILIATE_SHARAFDG_TEMPLATE") },
    { domain: "carrefouruae.com", template: readEnv("AFFILIATE_CARREFOUR_TEMPLATE") },
    { domain: "microless.com", template: readEnv("AFFILIATE_MICROLESS_TEMPLATE") },
  ];
  const all: DomainTemplate[] = [
    ...Object.entries(templates).map(([domain, template]) => ({ domain, template })),
    ...legacy.filter((entry) => entry.template.length > 0),
  ];
  const matches = all
    .filter((entry) => hostMatchesDomain(host, entry.domain) && isUsableTemplate(entry.template))
    .sort((a, b) => b.domain.length - a.domain.length);
  return matches[0] ?? null;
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
  if (!isUsableTemplate(template)) return clean;
  return template.replaceAll("{url}", encodeURIComponent(clean));
}

function wrapCatchAll(clean: string): string | null {
  const sovrnKey = readEnv("SOVRN_COMMERCE_KEY");
  if (sovrnKey) {
    const wrapped = `https://redirect.viglink.com?key=${enc(sovrnKey)}&u=${enc(clean)}`;
    if (isValidHttpUrl(wrapped.split("&u=")[0])) return wrapped;
    return null;
  }
  const skimId = readEnv("SKIMLINKS_ID");
  if (skimId) {
    const wrapped = `https://go.skimresources.com/?id=${enc(skimId)}&url=${enc(clean)}`;
    if (isValidHttpUrl(wrapped.split("&url=")[0])) return wrapped;
    return null;
  }
  return null;
}

/**
 * Wrap a validated direct product URL with the configured affiliate program.
 *
 * Precedence:
 *   1. Amazon.ae Associate tag (canonical `/dp/{ASIN}` URL or `tag=` param).
 *   2. Domain templates from `AFFILIATE_DOMAIN_TEMPLATES_JSON` and the legacy
 *      per-retailer template env vars, matched on exact/subdomain boundaries
 *      (longest domain wins, so `noon.com.evil.com` never matches `noon.com`).
 *   3. Catch-all sub-affiliate networks (Sovrn, then Skimlinks).
 *
 * Returns the original URL byte-for-byte when nothing applies, a template is
 * missing/invalid, or the host is in `AFFILIATE_EXCLUDED_DOMAINS`. Never
 * accepts a redirect target from user input.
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

  if (isExcludedDomain(host)) return clean;

  const retailer = retailerName.trim().toLowerCase();

  const amazonTag = readEnv("AMAZON_AE_TAG");
  if (amazonTag && /(^|\.)amazon\.ae$/i.test(host)) {
    if (/amazon\.ae$/i.test(host) || /amazon/i.test(retailer)) {
      return wrapAmazonUrl(clean, amazonTag);
    }
  }

  const template = findDomainTemplate(host);
  if (template) {
    return wrapTemplateUrl(clean, template.template);
  }

  return wrapCatchAll(clean) ?? clean;
}
