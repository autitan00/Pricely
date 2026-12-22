/**
 * Client-side helpers for the Pricely Trust Check tool.
 *
 * Everything here is pure string parsing — no network calls and no scraping.
 * The pasted store URL or name is only used to build one-click links to
 * public third-party checks that open in a new tab.
 */

export type TrustTargetKind = "domain" | "name";

export interface ParsedTrustTarget {
  /** Original input, trimmed. */
  raw: string;
  kind: TrustTargetKind;
  /** Normalised hostname (lowercase, no `www.`) when the input looks like a URL. */
  domain: string | null;
  /** Friendly label for the thing being checked. */
  label: string;
  /** Query used for public search fallbacks. */
  query: string;
}

export interface TrustCheckLink {
  id: "trustpilot" | "trustpilot-search" | "google" | "whois" | "safebrowsing";
  label: string;
  description: string;
  href: string;
  /** Short hostname shown on the card, e.g. `trustpilot.com`. */
  host: string;
  /** True when this is a direct lookup for an exact domain. */
  exact: boolean;
}

export interface TrustChecklistItem {
  id: string;
  label: string;
  hint: string;
}

export const safetyChecklist: TrustChecklistItem[] = [
  {
    id: "address",
    label: "UAE physical address and landline listed",
    hint: "A shop, showroom or warehouse address plus a UAE landline — not just a mobile number or WhatsApp.",
  },
  {
    id: "company",
    label: "Company name and trade licence details shown",
    hint: "Look for a legal entity name, trade licence number or a matching About/Contact page.",
  },
  {
    id: "returns",
    label: "Clear return and refund policy with a time window",
    hint: "Check who pays return shipping, whether opened boxes are accepted, and how refunds are issued.",
  },
  {
    id: "warranty",
    label: "Warranty type is stated before checkout",
    hint: "Is it UAE official (TDRA-compliant) warranty, seller warranty, or international? Get it in writing.",
  },
  {
    id: "price",
    label: "Price is realistic compared with other UAE stores",
    hint: "A discount far below major UAE retailers is a prompt to verify stock, warranty and seller identity.",
  },
  {
    id: "payment",
    label: "Secure payment options (card, Apple Pay, cash on delivery)",
    hint: "Be cautious if the only option is a direct bank transfer or a payment link sent over chat.",
  },
  {
    id: "contact",
    label: "Working support channel and responsive replies",
    hint: "Try email or phone before paying. A tracked, written answer is easier to rely on than a chat promise.",
  },
];

const DOMAIN_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i;
const TLD_LABEL = /^(?:[a-z]{2,24}|xn--[a-z0-9-]{2,59})$/i;

function normaliseDomainCandidate(candidate: string): string | null {
  const trimmed = candidate.trim().replace(/^["'<]+|[>"']+$/g, "");
  if (!trimmed) return null;

  // Reject obvious prose before involving the URL parser.
  if (/\s/.test(trimmed)) return null;

  let parsed: URL;
  try {
    parsed = new URL(trimmed.includes("://") ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;

  const host = parsed.hostname
    .toLowerCase()
    .replace(/\.$/, "")
    .replace(/^www\./, "");

  if (!host || host.length > 253) return null;
  if (host.includes("..")) return null;

  const labels = host.split(".");
  if (labels.length < 2) return null;
  if (!labels.every((label) => DOMAIN_LABEL.test(label))) return null;
  if (!TLD_LABEL.test(labels[labels.length - 1])) return null;

  return host;
}

/**
 * Safely turn a pasted website URL or store name into a lookup target.
 * Returns `null` for an empty input.
 */
export function parseTrustTarget(input: string): ParsedTrustTarget | null {
  const raw = input.replace(/\s+/g, " ").trim();
  if (!raw) return null;

  const looksLikeUrl =
    /^https?:\/\//i.test(raw) ||
    /^www\./i.test(raw) ||
    (/^[^\s/]+\.[a-z]{2,}/i.test(raw) && !/\s/.test(raw));

  if (looksLikeUrl) {
    const domain = normaliseDomainCandidate(raw);
    if (domain) {
      return {
        raw,
        kind: "domain",
        domain,
        label: domain,
        query: domain,
      };
    }
    // A malformed URL shouldn't be treated as a store name.
    if (/^https?:\/\//i.test(raw) || /^www\./i.test(raw)) return null;
  }

  return {
    raw,
    kind: "name",
    domain: null,
    label: raw,
    query: raw,
  };
}

function googleSearch(query: string): string {
  return `https://www.google.com/search?q=${encodeURIComponent(query)}`;
}

/**
 * Build one-click external verification links for the parsed target.
 * For store-name-only inputs, tools that need a hostname fall back to a
 * targeted search or the provider's public lookup page.
 */
export function buildTrustCheckLinks(target: ParsedTrustTarget): TrustCheckLink[] {
  const links: TrustCheckLink[] = [];
  const { domain, name } = { domain: target.domain, name: target.label };

  if (domain) {
    links.push({
      id: "trustpilot",
      label: "Trustpilot reviews",
      description: `Open Trustpilot's review page for ${domain}.`,
      href: `https://www.trustpilot.com/reviews/${encodeURIComponent(domain)}`,
      host: "trustpilot.com",
      exact: true,
    });
  }

  links.push({
    id: "trustpilot-search",
    label: domain ? "Search Trustpilot (fallback)" : "Search Trustpilot",
    description: domain
      ? "If the direct profile URL doesn't load, search Trustpilot for this domain."
      : `Search Trustpilot for the store name “${name}”.`,
    href: `https://www.trustpilot.com/search?query=${encodeURIComponent(target.query)}`,
    host: "trustpilot.com",
    exact: false,
  });

  links.push({
    id: "google",
    label: "Google scam & review search",
    description: `Search Google for “${name} reviews UAE” and look for scam warnings or complaints.`,
    href: googleSearch(`${target.query} reviews UAE`),
    host: "google.com",
    exact: false,
  });

  if (domain) {
    links.push({
      id: "whois",
      label: "WHOIS / domain age",
      description: `Check when ${domain} was registered and who owns it.`,
      href: `https://who.is/whois/${encodeURIComponent(domain)}`,
      host: "who.is",
      exact: true,
    });
  } else {
    links.push({
      id: "whois",
      label: "Find the domain & WHOIS",
      description: "Search for the store's real website, then check its registration age on WHOIS.",
      href: googleSearch(`${target.query} whois domain age`),
      host: "google.com",
      exact: false,
    });
  }

  if (domain) {
    links.push({
      id: "safebrowsing",
      label: "Google Safe Browsing status",
      description: `See whether Google flags ${domain} for malware, phishing or deceptive content.`,
      href: `https://transparencyreport.google.com/safe-browsing/search?url=${encodeURIComponent(`https://${domain}`)}`,
      host: "transparencyreport.google.com",
      exact: true,
    });
  } else {
    links.push({
      id: "safebrowsing",
      label: "Google Safe Browsing lookup",
      description: "Open Google's Safe Browsing tool and paste the store's full website URL.",
      href: "https://transparencyreport.google.com/safe-browsing/search",
      host: "transparencyreport.google.com",
      exact: false,
    });
  }

  return links;
}

export type ChecklistTone = "empty" | "low" | "partial" | "strong";

export interface ChecklistSummary {
  checked: number;
  total: number;
  remaining: TrustChecklistItem[];
  tone: ChecklistTone;
  headline: string;
  detail: string;
}

/**
 * Transparent, self-reported summary of the checklist. Deliberately avoids
 * producing a score, rating or safety verdict.
 */
export function summarizeChecklist(checkedIds: readonly string[]): ChecklistSummary {
  const checkedSet = new Set(checkedIds);
  const remaining = safetyChecklist.filter((item) => !checkedSet.has(item.id));
  const checked = safetyChecklist.length - remaining.length;
  const total = safetyChecklist.length;

  let tone: ChecklistTone;
  let headline: string;
  let detail: string;

  if (checked === 0) {
    tone = "empty";
    headline = "No checks confirmed yet";
    detail =
      "Tick the items you have personally verified on the retailer's website or public records.";
  } else if (checked <= 2) {
    tone = "low";
    headline = `You confirmed ${checked} of ${total} checks`;
    detail =
      "Several basics are still unconfirmed. Treat the offer as unverified and ask the store directly before paying.";
  } else if (checked < total) {
    tone = "partial";
    headline = `You confirmed ${checked} of ${total} checks`;
    detail =
      "Some basics are covered, but there are still gaps. Confirm the remaining items in writing before you pay.";
  } else {
    tone = "strong";
    headline = `You confirmed all ${total} checks`;
    detail =
      "Most basic safeguards look covered by your own checks. That still isn't a guarantee — pay by a method that offers chargeback protection.";
  }

  return { checked, total, remaining, tone, headline, detail };
}
