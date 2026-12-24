/**
 * Shared price-cache configuration.
 *
 * Server runs read `PRICE_CACHE_TTL_HOURS` at runtime. Client bundles fall back
 * to `NEXT_PUBLIC_PRICE_CACHE_TTL_HOURS` (or the 12-hour default) because
 * non-public env vars are not exposed to the browser.
 */
function parseHours(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(168, Math.max(1, parsed));
}

const DEFAULT_HOURS = 12;

const serverHours = process.env.PRICE_CACHE_TTL_HOURS;
const publicHours = process.env.NEXT_PUBLIC_PRICE_CACHE_TTL_HOURS;

export const PRICE_CACHE_TTL_HOURS = parseHours(
  serverHours ?? publicHours,
  DEFAULT_HOURS,
);

export const PRICE_CACHE_TTL_MS = PRICE_CACHE_TTL_HOURS * 60 * 60 * 1000;

/** Copy-safe label, e.g. `12 hours`. */
export const PRICE_CACHE_TTL_LABEL = `${PRICE_CACHE_TTL_HOURS} hour${
  PRICE_CACHE_TTL_HOURS === 1 ? "" : "s"
}`;
