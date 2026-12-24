import { SAMPLE_NOW } from "@/lib/mock-data";

export interface PriceHistoryPoint {
  /** ISO date string for the trend point. */
  iso: string;
  /** Short axis label, e.g. `13 Nov`. */
  label: string;
  /** Total landed price in AED. */
  price: number;
}

export interface PriceHistoryStats {
  low: number;
  high: number;
  average: number;
  first: number;
  change: number;
  changePercent: number;
}

function hashString(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

const DAY_MS = 24 * 60 * 60 * 1000;

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "Asia/Dubai",
});

/**
 * Deterministic, clearly illustrative 30-day trend for sample/fallback products.
 *
 * IMPORTANT: this is invented demonstration data and must always be labelled
 * "Illustrative sample trend" in the UI. Live products must never use it.
 */
export function buildIllustrativePriceHistory(
  slug: string,
  currentLowest: number,
  days = 30,
): PriceHistoryPoint[] {
  const safeBase = Number.isFinite(currentLowest) && currentLowest > 0 ? currentLowest : 1000;
  const random = mulberry32(hashString(`pricely-sample-trend:${slug}`));
  // Start a little above today's price and drift down with gentle noise.
  const startPremium = 0.025 + random() * 0.075;
  const points: PriceHistoryPoint[] = [];

  for (let index = 0; index < days; index += 1) {
    const progress = days <= 1 ? 1 : index / (days - 1);
    const trend = 1 + startPremium * (1 - progress);
    const noiseAmount = index === days - 1 ? 0 : 0.018;
    const noise = (random() - 0.5) * 2 * noiseAmount;
    const factor = Math.max(0.9, Math.min(1.14, trend + noise));
    const price =
      index === days - 1 ? Math.round(safeBase) : Math.max(1, Math.round(safeBase * factor));
    const date = new Date(SAMPLE_NOW.getTime() - (days - 1 - index) * DAY_MS);

    points.push({
      iso: date.toISOString(),
      label: dayFormatter.format(date),
      price,
    });
  }

  return points;
}

/** Date label for a real recorded snapshot, in UAE time. */
export function formatHistoryDate(iso: string): string {
  const date = new Date(iso);
  if (!Number.isFinite(date.getTime())) return "—";
  return dayFormatter.format(date);
}

export function summarizeHistory(points: PriceHistoryPoint[]): PriceHistoryStats {
  if (points.length === 0) {
    return { low: 0, high: 0, average: 0, first: 0, change: 0, changePercent: 0 };
  }
  const prices = points.map((point) => point.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const average = Math.round(prices.reduce((sum, price) => sum + price, 0) / prices.length);
  const first = prices[0];
  const latest = prices[prices.length - 1];
  const change = latest - first;
  return {
    low,
    high,
    average,
    first,
    change,
    changePercent: first > 0 ? (change / first) * 100 : 0,
  };
}
