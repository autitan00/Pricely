export const SITE_NAME = "Pricely";

export const SITE_TAGLINE = "Find better prices. Shop with confidence.";

export const SITE_DESCRIPTION =
  "Compare total landed prices across UAE retailers for beauty, fashion, tech, home, baby, books and more — shipping included, seller trust checks, buying guides and honest deal rankings.";

export const SITE_DEFAULT_TITLE =
  "Pricely — UAE Price Comparison & Seller Trust";

function normalizeSiteUrl(raw: string | undefined): string | null {
  const value = raw?.trim();
  if (!value) return null;
  const candidate = /^https?:\/\//i.test(value)
    ? value
    : `https://${value.replace(/^\/+/, "")}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    if (!parsed.hostname) return null;
    return parsed.origin + parsed.pathname.replace(/\/+$/, "");
  } catch {
    return null;
  }
}

export function resolveSiteUrl(): string {
  const configured = normalizeSiteUrl(process.env.NEXT_PUBLIC_SITE_URL);
  if (configured) return configured;

  // Vercel exposes the stable production hostname even on preview deploys.
  for (const key of ["VERCEL_PROJECT_PRODUCTION_URL", "VERCEL_URL"] as const) {
    const value = normalizeSiteUrl(process.env[key]);
    if (value) return value;
  }

  // Development fallback only. Production deployments must set
  // NEXT_PUBLIC_SITE_URL (or run on Vercel with its automatic URL variables).
  return `http://localhost:${process.env.PORT?.trim() || "3000"}`;
}

export const SITE_URL = resolveSiteUrl();

export function absoluteUrl(path = "/"): string {
  if (!path || path === "/") return SITE_URL;
  if (/^https?:\/\//i.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
