export const SITE_NAME = "Pricely";

export const SITE_TAGLINE = "Find better prices. Shop with confidence.";

export const SITE_DESCRIPTION =
  "Compare total landed prices from UAE electronics retailers, with shipping included, seller trust checks, buying guides and honest deal rankings.";

export const SITE_DEFAULT_TITLE =
  "Pricely — UAE Price Comparison & Seller Trust";

function resolveSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  const vercelUrl = process.env.VERCEL_URL?.trim();
  if (vercelUrl) {
    const withProtocol = /^https?:\/\//i.test(vercelUrl)
      ? vercelUrl
      : `https://${vercelUrl}`;
    return withProtocol.replace(/\/+$/, "");
  }

  return "http://localhost:3000";
}

export const SITE_URL = resolveSiteUrl();

export function absoluteUrl(path = "/"): string {
  if (!path || path === "/") return SITE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
