"use client";

import { useMemo } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Info, LineChart as LineChartIcon, TrendingDown, TrendingUp } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  formatAED,
  lowestTotal,
  type ProductWithOffers,
} from "@/lib/mock-data";
import {
  buildIllustrativePriceHistory,
  formatHistoryDate,
  summarizeHistory,
  type PriceHistoryPoint,
} from "@/lib/price-history";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";
import type {
  ComparisonMeta,
  PriceChangeSummary,
  PriceHistorySnapshot,
} from "@/types/pricely";

function HistoryTooltip({
  active,
  payload,
  sample,
}: {
  active?: boolean;
  payload?: Array<{ payload?: PriceHistoryPoint }>;
  sample?: boolean;
}) {
  if (!active || !payload?.length) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  return (
    <div className="rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs shadow-lg">
      <p className="font-medium text-slate-500">{point.label}</p>
      <p className="mt-0.5 font-semibold tabular-nums text-navy">
        {formatAED(point.price)}
      </p>
      <p className="mt-0.5 text-[10px] text-slate-400">
        {sample ? "Illustrative sample" : "Recorded live snapshot"}
      </p>
    </div>
  );
}

export function PriceHistoryCard({
  product,
  meta,
  history = [],
  priceChange,
}: {
  product: ProductWithOffers;
  meta: ComparisonMeta;
  history?: PriceHistorySnapshot[];
  priceChange?: PriceChangeSummary | null;
}) {
  const currentLowest = lowestTotal(product);
  const isSample = meta.isFallback || !product.isLive;

  const recordedPoints = useMemo<PriceHistoryPoint[]>(
    () =>
      history.map((snapshot) => ({
        iso: snapshot.recordedAt,
        label: formatHistoryDate(snapshot.recordedAt),
        price: Math.round(snapshot.lowestTotalAed),
      })),
    [history],
  );

  const hasRecordedTrend = !isSample && recordedPoints.length >= 2;
  const mode: "sample" | "real" | "empty" = isSample
    ? "sample"
    : hasRecordedTrend
      ? "real"
      : "empty";

  const points = useMemo(
    () =>
      mode === "sample"
        ? buildIllustrativePriceHistory(product.slug, currentLowest)
        : mode === "real"
          ? recordedPoints
          : [],
    [mode, product.slug, currentLowest, recordedPoints],
  );
  const stats = useMemo(() => summarizeHistory(points), [points]);
  const changeLabel =
    stats.change === 0
      ? mode === "real"
        ? "Flat since first recorded price"
        : "Flat vs 30 days ago"
      : `${stats.change < 0 ? "Down" : "Up"} ${formatAED(
          Math.abs(stats.change),
        )} (${Math.abs(stats.changePercent).toFixed(1)}%) ${
          mode === "real" ? "since first recorded price" : "vs 30 days ago"
        }`;

  return (
    <section
      aria-label="Price history"
      className="flex min-w-0 flex-col rounded-2xl border border-line bg-white p-4 sm:p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
            <LineChartIcon className="size-3.5" />
            Price History
          </p>
          <h2 className="mt-1 text-base font-semibold tracking-tight text-navy sm:text-lg">
            {mode === "real"
              ? "Recorded lowest total trend"
              : "30-day lowest total trend"}
          </h2>
        </div>
        {mode === "sample" ? (
          <Badge
            variant="outline"
            className="border-amber-200 bg-amber-50 text-[10px] font-semibold text-amber-800"
          >
            Illustrative sample trend
          </Badge>
        ) : mode === "real" ? (
          <Badge
            variant="outline"
            className="border-blue-100 bg-electric-soft text-[10px] font-semibold text-electric"
          >
            {recordedPoints.length} recorded snapshots
          </Badge>
        ) : (
          <Badge
            variant="outline"
            className="border-line bg-mist text-[10px] font-medium text-slate-500"
          >
            Tracking started
          </Badge>
        )}
      </div>

      {mode === "empty" ? (
        <div className="mt-4 flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-mist/50 px-4 py-8 text-center">
          <span className="grid size-11 place-items-center rounded-full bg-white text-electric ring-1 ring-line">
            <LineChartIcon className="size-5" />
          </span>
          <p className="mt-3 max-w-md text-sm font-semibold leading-snug text-navy">
            Price tracking starts from your first search — no historical data recorded
            yet
          </p>
          <p className="mt-1.5 max-w-md text-xs leading-relaxed text-slate-500">
            We don&apos;t invent or backfill past prices for live results. This live quote
            is currently{" "}
            <span className="font-semibold text-navy">{formatAED(currentLowest)}</span>{" "}
            including shipping; recorded price points will appear here as the scheduled
            refresh records real snapshots.
          </p>
          <p className="mt-3 inline-flex items-center gap-1 rounded-full border border-line bg-white px-2.5 py-1 text-[10px] font-medium text-slate-500">
            <Info className="size-3" />
            Live quotes are cached for up to {PRICE_CACHE_TTL_HOURS} hours
          </p>
        </div>
      ) : (
        <>
          <div className="mt-3 flex flex-wrap items-end gap-x-5 gap-y-2">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Today&apos;s lowest total
              </p>
              <p className="mt-0.5 text-2xl font-semibold tracking-tight tabular-nums text-navy">
                {formatAED(currentLowest)}
              </p>
            </div>
            <dl className="flex gap-4 text-xs text-slate-500">
              <div>
                <dt>{mode === "real" ? "Recorded low" : "30-day low"}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-navy">
                  {formatAED(stats.low)}
                </dd>
              </div>
              <div>
                <dt>{mode === "real" ? "Recorded high" : "30-day high"}</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-navy">
                  {formatAED(stats.high)}
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-3 h-44 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer
              width="100%"
              height="100%"
              initialDimension={{ width: 320, height: 176 }}
            >
              <LineChart
                data={points}
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#e2e8f0"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={28}
                  interval="preserveStartEnd"
                />
                <YAxis
                  width={54}
                  tick={{ fontSize: 10, fill: "#64748b" }}
                  tickLine={false}
                  axisLine={false}
                  domain={["dataMin - 40", "dataMax + 40"]}
                  tickFormatter={(value: number) =>
                    new Intl.NumberFormat("en-US").format(Math.round(value))
                  }
                />
                <Tooltip content={<HistoryTooltip sample={mode === "sample"} />} />
                <Line
                  type="monotone"
                  dataKey="price"
                  stroke="#2563eb"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{
                    r: 4,
                    fill: "#2563eb",
                    stroke: "#ffffff",
                    strokeWidth: 2,
                  }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
              {stats.change <= 0 ? (
                <TrendingDown className="size-3.5 text-emerald-600" />
              ) : (
                <TrendingUp className="size-3.5 text-amber-600" />
              )}
              {changeLabel}
            </span>
            {mode === "sample" ? (
              <span className="inline-flex items-center gap-1 text-slate-400">
                <Info className="size-3" />
                Illustrative only — not recorded market prices
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Info className="size-3" />
                {priceChange
                  ? `Latest change ${priceChange.direction === "dropped" ? "down" : "up"} ${formatAED(
                      Math.abs(priceChange.deltaAed),
                    )} vs previous snapshot`
                  : "Real recorded snapshots from scheduled refreshes"}
              </span>
            )}
          </div>
        </>
      )}
    </section>
  );
}
