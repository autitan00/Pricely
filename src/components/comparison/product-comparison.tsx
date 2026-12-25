"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpDown,
  ArrowUpRight,
  ChevronRight,
  Flag,
  Info,
  PackageX,
  RotateCcw,
  SearchX,
  ShieldCheck,
  TrendingDown,
} from "lucide-react";

import { DealDialog } from "@/components/comparison/deal-dialog";
import { LiveStatusBadge } from "@/components/comparison/live-status-badge";
import { ReportIssueDialog } from "@/components/comparison/report-issue-dialog";
import { TrustSheet } from "@/components/comparison/trust-sheet";
import { ConditionBadge, WarrantyBadge } from "@/components/offer-badges";
import { PriceHistoryCard } from "@/components/price-history-card";
import { ProductVisual } from "@/components/product-visual";
import { JsonLd } from "@/components/seo/json-ld";
import { StoreLogo } from "@/components/store-logo";
import { TargetPriceAlert } from "@/components/target-price-alert";
import { WishlistButton } from "@/components/wishlist-button";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  formatAED,
  lowestOffer,
  offerVerificationLabel,
  shippingLabel,
  timeAgoFromNow,
  totalCost,
  type OfferWithStore,
  type ProductWithOffers,
} from "@/lib/mock-data";
import { liveProductSchema } from "@/lib/seo";
import type {
  ComparisonMeta,
  ConditionFilter,
  PriceChangeSummary,
  PriceHistorySnapshot,
  StoreScope,
} from "@/types/pricely";
import { cn } from "@/lib/utils";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";

const DEFAULT_META: ComparisonMeta = {
  source: "fallback",
  isFallback: true,
  fetchedAt: null,
};

type OfferSort = "price" | "shipping" | "retailer" | "rating";

const SORT_LABELS: Record<OfferSort, string> = {
  price: "lowest total landed cost",
  shipping: "lowest shipping cost",
  retailer: "retailer name",
  rating: "highest seller rating",
};

function reportClick(offer: OfferWithStore, productSlug: string) {
  try {
    void fetch("/api/track-click", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        retailer: offer.store.name,
        productSlug,
        linkType: offer.linkType ?? (offer.isSearchLink ? "search_fallback" : "direct_product"),
      }),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Tracking is best-effort only.
  }
}

export function ProductComparison({
  product,
  meta = DEFAULT_META,
  history,
  priceChange,
}: {
  product: ProductWithOffers;
  meta?: ComparisonMeta;
  history?: PriceHistorySnapshot[];
  priceChange?: PriceChangeSummary | null;
}) {
  const [sort, setSort] = useState<OfferSort>("price");
  const [scope, setScope] = useState<StoreScope>("all");
  const [freeOnly, setFreeOnly] = useState(false);
  const [condition, setCondition] = useState<ConditionFilter>("all");
  const [trustOffer, setTrustOffer] = useState<OfferWithStore | null>(null);
  const [dealOffer, setDealOffer] = useState<OfferWithStore | null>(null);
  const [reportOffer, setReportOffer] = useState<OfferWithStore | null>(null);

  const best = lowestOffer(product);
  const authorizedCount = product.offers.filter(
    (offer) => offer.storeType !== "Independent Store",
  ).length;
  const freeCount = product.offers.filter((offer) => offer.shippingAed === 0).length;
  const outOfStockCount = product.offers.filter((offer) => !offer.inStock).length;
  const filtersActive = freeOnly || condition !== "all" || scope !== "all";
  const hasRatedSellers = product.offers.some((offer) => offer.shopTrust.verified);
  const effectiveSort: OfferSort =
    sort === "rating" && !hasRatedSellers ? "price" : sort;

  const visibleOffers = useMemo(() => {
    const filtered = product.offers.filter(
      (offer) =>
        (scope === "all" || offer.storeType !== "Independent Store") &&
        (!freeOnly || offer.shippingAed === 0) &&
        (condition === "all" || offer.condition === condition),
    );
    return [...filtered].sort((a, b) => {
      // Out-of-stock offers always sink to the bottom, regardless of sort.
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      switch (effectiveSort) {
        case "shipping":
          return a.shippingAed - b.shippingAed || totalCost(a) - totalCost(b);
        case "retailer":
          return a.store.name.localeCompare(b.store.name) || totalCost(a) - totalCost(b);
        case "rating":
          return (
            b.shopTrust.score - a.shopTrust.score || totalCost(a) - totalCost(b)
          );
        default:
          return totalCost(a) - totalCost(b);
      }
    });
  }, [product.offers, scope, freeOnly, condition, effectiveSort]);

  const inStockVisible = visibleOffers.filter((offer) => offer.inStock);
  const visibleTotals = inStockVisible.map(totalCost);
  const bestVisible = inStockVisible.length ? Math.min(...visibleTotals) : 0;

  const resetFilters = () => {
    setScope("all");
    setFreeOnly(false);
    setCondition("all");
    setSort("price");
  };

  const openDeal = (offer: OfferWithStore) => {
    reportClick(offer, product.slug);
    setDealOffer(offer);
  };

  const productSchema = meta.isFallback ? null : liveProductSchema(product);

  const sortHeader = (key: OfferSort, label: string) => (
    <button
      type="button"
      onClick={() => setSort(key)}
      className={cn(
        "inline-flex items-center gap-1 text-[11px] font-medium uppercase tracking-wide transition-colors",
        effectiveSort === key ? "text-navy" : "text-slate-500 hover:text-navy",
      )}
    >
      {label}
      <ArrowUpDown className="size-3" />
    </button>
  );

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      {productSchema ? <JsonLd data={productSchema} /> : null}

      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/" className="hover:text-navy">
          Home
        </Link>
        <ChevronRight className="size-3 text-slate-300" />
        <Link
          href={`/search?category=${encodeURIComponent(product.category)}`}
          className="hover:text-navy"
        >
          {product.category}
        </Link>
        <ChevronRight className="size-3 text-slate-300" />
        <span className="truncate text-slate-400">{product.name}</span>
      </nav>

      <header className="mt-3 grid gap-5 rounded-lg border border-line bg-white p-4 sm:p-5 lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)] lg:gap-6">
        <div className="rounded-md border border-line bg-white p-2">
          <ProductVisual
            icon={product.icon}
            imageUrl={product.imageUrl}
            label={product.isLive ? undefined : "Sample photo"}
            className="aspect-[4/3] w-full"
            imageClassName="p-4 sm:p-6"
            iconClassName="size-20"
          />
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
              {product.category}
            </span>
            <span className="text-slate-300">·</span>
            <LiveStatusBadge meta={meta} />
          </div>

          <h1 className="mt-1.5 text-xl font-semibold leading-snug tracking-tight text-navy sm:text-2xl">
            {product.name}
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm leading-relaxed text-slate-600">
            {product.blurb}
          </p>

          {product.isLive ? (
            <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
              <Info className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
              <span>
                Confirm the exact model, storage, colour and region on the retailer&apos;s
                page before buying.
              </span>
            </p>
          ) : (
            <dl className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-500">
              <div className="flex items-baseline gap-1.5">
                <dt>Model</dt>
                <dd className="font-mono font-medium text-navy">{product.exactModelNumber}</dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt>GTIN</dt>
                <dd className="font-mono text-slate-600">{product.gtinBarcode}</dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt>Brand</dt>
                <dd className="text-slate-600">{product.brand}</dd>
              </div>
            </dl>
          )}

          {product.specs.length > 0 ? (
            <p className="mt-2 text-[11px] text-slate-500">{product.specs.join(" · ")}</p>
          ) : null}

          <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-line pt-4">
            <div>
              <p className="text-[11px] text-slate-500">Lowest in-stock total (AED)</p>
              <p className="mt-0.5 text-3xl font-semibold tracking-tight text-navy tabular-nums">
                {formatAED(totalCost(best))}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span>At {best.store.name}</span>
                <span className="text-slate-300">·</span>
                <WarrantyBadge warranty={best.warrantyType} compact />
              </p>
            </div>
            <div className="text-xs text-slate-500 sm:text-right">
              <p className="tabular-nums">
                {product.offers.length} stores compared · {freeCount} ship free
              </p>
              <p className="mt-0.5 tabular-nums">
                {authorizedCount} authorized &amp; major stores · {outOfStockCount} out of stock
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <WishlistButton slug={product.slug} name={product.name} />
            <Button
              asChild
              variant="outline"
              className="h-9 rounded-md border-line bg-white px-3 text-sm font-medium text-navy shadow-none hover:bg-mist"
            >
              <a href="#offers">Compare {product.offers.length} offers</a>
            </Button>
          </div>
        </div>
      </header>

      <section
        aria-label="Price history and target price alert"
        className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
      >
        <PriceHistoryCard
          product={product}
          meta={meta}
          history={history}
          priceChange={priceChange}
        />
        <TargetPriceAlert
          slug={product.slug}
          name={product.name}
          currentPrice={totalCost(best)}
        />
      </section>

      <section id="offers" className="mt-8 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold tracking-tight text-navy sm:text-xl">
              Compare {product.offers.length} retailer offers
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {product.offers.length} UAE stores found · Sorted by {SORT_LABELS[effectiveSort]}
              {meta.fetchedAt ? ` · Updated ${timeAgoFromNow(meta.fetchedAt)}` : ""}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {priceChange ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[11px] font-medium tabular-nums",
                  priceChange.direction === "dropped"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700",
                )}
              >
                <TrendingDown className="size-3" />
                {priceChange.direction === "dropped" ? "Dropped " : "Rose "}
                {formatAED(Math.abs(priceChange.deltaAed))}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-line bg-white">
          {visibleOffers.length > 0 ? (
            <>
              {/* Desktop: dense sortable merchant table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[900px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line bg-mist">
                      <th className="px-4 py-2.5">{sortHeader("retailer", "Retailer")}</th>
                      <th className="px-3 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Item / condition
                      </th>
                      <th className="px-3 py-2.5">{sortHeader("shipping", "Shipping")}</th>
                      <th className="px-3 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Stock
                      </th>
                      <th className="px-3 py-2.5 text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Updated
                      </th>
                      <th className="px-3 py-2.5 text-right">
                        {sortHeader("price", "Total (AED)")}
                      </th>
                      <th className="px-3 py-2.5 text-right text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        vs cheapest
                      </th>
                      <th className="px-4 py-2.5 text-right text-[11px] font-medium uppercase tracking-wide text-slate-500">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleOffers.map((offer) => {
                      const total = totalCost(offer);
                      const isBest = offer.inStock && Math.abs(total - bestVisible) < 0.005;
                      const delta = total - bestVisible;

                      return (
                        <tr
                          key={offer.id}
                          className={cn(
                            "border-b border-line align-top last:border-0",
                            isBest && "bg-emerald-50/40",
                            !offer.inStock && "bg-mist/60",
                          )}
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-start gap-2.5">
                              <StoreLogo
                                store={offer.store}
                                className={cn(
                                  "size-8",
                                  !offer.inStock && "opacity-50 grayscale",
                                )}
                              />
                              <div className="min-w-0">
                                <p
                                  className={cn(
                                    "truncate text-sm font-medium",
                                    offer.inStock ? "text-navy" : "text-slate-500",
                                  )}
                                >
                                  {offer.store.name}
                                </p>
                                <p className="truncate text-[11px] text-slate-500">
                                  Sold by {offer.shopTrust.sellerName}
                                </p>
                                <button
                                  type="button"
                                  onClick={() => setTrustOffer(offer)}
                                  aria-label={`Check seller trust for ${offer.store.name}`}
                                  className="mt-0.5 text-[11px] font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-electric-dark"
                                >
                                  {offer.shopTrust.verified
                                    ? `Trust ${offer.shopTrust.score} ↗`
                                    : "Trust ↗"}
                                </button>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-3">
                            <ConditionBadge condition={offer.condition} />
                            <p className="mt-1 text-[11px] text-slate-600">
                              {offer.warrantyType}
                            </p>
                            <p className="text-[11px] text-slate-500">{offer.storeType}</p>
                          </td>
                          <td className="px-3 py-3 text-xs tabular-nums">
                            {offer.shippingAed === 0 ? (
                              <span className="text-emerald-700">Free</span>
                            ) : (
                              <span className={offer.inStock ? "text-navy" : "text-slate-500"}>
                                {formatAED(offer.shippingAed)}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-3 text-xs">
                            {offer.inStock ? (
                              <span className="inline-flex items-center gap-1.5 text-emerald-700">
                                <span className="size-1.5 rounded-full bg-emerald-600" />
                                In stock
                              </span>
                            ) : (
                              <span className="inline-flex items-start gap-1 text-slate-500">
                                <PackageX className="mt-px size-3 shrink-0" />
                                <span>{offer.stockNote ?? "Out of stock"}</span>
                              </span>
                            )}
                          </td>
                          <td
                            className="px-3 py-3 text-[11px] text-slate-500"
                            title={offerVerificationLabel(offer)}
                          >
                            {timeAgoFromNow(offer.lastVerifiedAt)}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <span
                              className={cn(
                                "text-sm font-semibold tabular-nums",
                                offer.inStock
                                  ? "text-navy"
                                  : "text-slate-400 line-through",
                              )}
                            >
                              {formatAED(total)}
                            </span>
                            {isBest ? (
                              <p className="text-[10px] font-medium uppercase tracking-wide text-emerald-700">
                                Lowest total
                              </p>
                            ) : null}
                          </td>
                          <td className="px-3 py-3 text-right text-xs tabular-nums">
                            {!offer.inStock ? (
                              <span className="text-slate-400">—</span>
                            ) : isBest ? (
                              <span className="font-medium text-emerald-700">Lowest</span>
                            ) : (
                              <span className="text-slate-500">+{formatAED(delta)}</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              onClick={() => openDeal(offer)}
                              disabled={!offer.inStock}
                              className={cn(
                                "inline-flex h-8 items-center gap-1 rounded-md px-2.5 text-xs font-semibold transition-colors",
                                offer.inStock
                                  ? "bg-electric-dark text-white hover:bg-navy"
                                  : "cursor-not-allowed bg-slate-200 text-slate-500",
                              )}
                            >
                              {offer.inStock ? "Go to store" : "Out of stock"}
                              {offer.inStock ? <ArrowUpRight className="size-3.5" /> : null}
                            </button>
                            <div className="mt-1">
                              <button
                                type="button"
                                onClick={() => setReportOffer(offer)}
                                aria-label={`Report wrong price for ${offer.store.name}`}
                                className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-amber-700"
                              >
                                <Flag className="size-3" />
                                Report
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / tablet: compact rows */}
              <ul className="divide-y divide-line lg:hidden">
                {visibleOffers.map((offer) => {
                  const total = totalCost(offer);
                  const isBest = offer.inStock && Math.abs(total - bestVisible) < 0.005;
                  const delta = total - bestVisible;

                  return (
                    <li
                      key={offer.id}
                      className={cn(
                        "p-3.5",
                        isBest && "bg-emerald-50/40",
                        !offer.inStock && "bg-mist/60",
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-2.5">
                          <StoreLogo
                            store={offer.store}
                            className={cn(
                              "size-8",
                              !offer.inStock && "opacity-50 grayscale",
                            )}
                          />
                          <div className="min-w-0">
                            <p
                              className={cn(
                                "truncate text-sm font-medium",
                                offer.inStock ? "text-navy" : "text-slate-500",
                              )}
                            >
                              {offer.store.name}
                            </p>
                            <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                              <ConditionBadge condition={offer.condition} />
                              {offer.inStock ? (
                                <span className="text-[11px] text-emerald-700">In stock</span>
                              ) : (
                                <span className="text-[11px] text-slate-500">
                                  {offer.stockNote ?? "Out of stock"}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <p
                            className={cn(
                              "text-base font-semibold tabular-nums",
                              offer.inStock ? "text-navy" : "text-slate-400 line-through",
                            )}
                          >
                            {formatAED(total)}
                          </p>
                          <p className="text-[11px] tabular-nums text-slate-500">
                            {!offer.inStock
                              ? "—"
                              : isBest
                                ? "Lowest"
                                : `+${formatAED(delta)}`}
                          </p>
                        </div>
                      </div>

                      <p className="mt-2 text-[11px] text-slate-500">
                        Shipping:{" "}
                        {offer.shippingAed === 0
                          ? "Free"
                          : formatAED(offer.shippingAed)}{" "}
                        · {offer.warrantyType} · {offer.storeType}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {offerVerificationLabel(offer)}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => setTrustOffer(offer)}
                          className="text-[11px] font-medium text-slate-600 underline decoration-slate-300 underline-offset-2 hover:text-electric-dark"
                        >
                          {offer.shopTrust.verified
                            ? `Trust ${offer.shopTrust.score} ↗`
                            : "Trust ↗"}
                        </button>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setReportOffer(offer)}
                            aria-label={`Report wrong price for ${offer.store.name}`}
                            className="grid size-8 place-items-center rounded-md border border-line text-slate-400 hover:text-amber-700"
                          >
                            <Flag className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openDeal(offer)}
                            disabled={!offer.inStock}
                            className={cn(
                              "inline-flex h-8 items-center gap-1 rounded-md px-3 text-xs font-semibold",
                              offer.inStock
                                ? "bg-electric-dark text-white hover:bg-navy"
                                : "cursor-not-allowed bg-slate-200 text-slate-500",
                            )}
                          >
                            {offer.inStock ? "Go to store" : "Out of stock"}
                            {offer.inStock ? <ArrowUpRight className="size-3.5" /> : null}
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : (
            <div className="px-6 py-12 text-center">
              <SearchX className="mx-auto size-6 text-slate-400" />
              <p className="mt-3 text-sm font-semibold text-navy">
                No offers match these filters
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                Clear the store scope, free-shipping or condition filters to see every offer
                for this model.
              </p>
              <Button
                type="button"
                onClick={resetFilters}
                variant="outline"
                size="sm"
                className="mt-4 gap-1.5 border-line bg-white text-navy hover:bg-mist"
              >
                <RotateCcw className="size-3.5" /> Clear filters
              </Button>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-mist/60 p-3">
            <span className="hidden text-xs text-slate-500 sm:inline">Sort</span>
            <div
              role="group"
              aria-label="Sort offers"
              className="flex rounded-md border border-line bg-white p-0.5"
            >
              {(
                [
                  { key: "price", label: "Lowest total" },
                  { key: "shipping", label: "Shipping" },
                  { key: "retailer", label: "Retailer" },
                  ...(hasRatedSellers ? [{ key: "rating", label: "Seller rating" }] : []),
                ] as { key: OfferSort; label: string }[]
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setSort(option.key)}
                  aria-pressed={effectiveSort === option.key}
                  className={cn(
                    "h-8 rounded-sm px-2.5 text-xs font-medium transition-colors",
                    effectiveSort === option.key
                      ? "bg-navy text-white"
                      : "text-slate-600 hover:bg-mist hover:text-navy",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <label className="flex h-9 cursor-pointer select-none items-center gap-2 rounded-md border border-line bg-white px-2.5 text-xs font-medium text-slate-600 hover:bg-mist">
              <Checkbox
                checked={freeOnly}
                onCheckedChange={(value) => setFreeOnly(Boolean(value))}
              />
              Free shipping
            </label>

            <div
              role="group"
              aria-label="Filter by condition"
              className="flex rounded-md border border-line bg-white p-0.5"
            >
              {(
                [
                  { key: "all", label: "All" },
                  { key: "New", label: "New" },
                  { key: "Refurbished", label: "Refurbished" },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setCondition(option.key)}
                  aria-pressed={condition === option.key}
                  className={cn(
                    "h-8 rounded-sm px-2.5 text-xs font-medium transition-colors",
                    condition === option.key
                      ? "bg-navy text-white"
                      : "text-slate-600 hover:bg-mist hover:text-navy",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            <div
              role="group"
              aria-label="Store scope"
              className="flex rounded-md border border-line bg-white p-0.5"
            >
              {(
                [
                  { key: "all", label: "All stores" },
                  { key: "authorized", label: "Authorized only" },
                ] as const
              ).map((option) => (
                <button
                  key={option.key}
                  type="button"
                  onClick={() => setScope(option.key)}
                  aria-pressed={scope === option.key}
                  className={cn(
                    "h-8 rounded-sm px-2.5 text-xs font-medium transition-colors",
                    scope === option.key
                      ? "bg-navy text-white"
                      : "text-slate-600 hover:bg-mist hover:text-navy",
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {filtersActive ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={resetFilters}
                className="h-8 gap-1 px-2 text-xs font-medium text-slate-500 hover:bg-mist hover:text-navy"
              >
                <RotateCcw className="size-3" />
                Reset
              </Button>
            ) : null}

            <span className="ml-auto text-xs text-slate-500 tabular-nums">
              {visibleOffers.length} of {product.offers.length} offers
            </span>
          </div>
        </div>

        <div className="mt-3 flex items-start gap-2 border-t border-line pt-3 text-[11px] leading-relaxed text-slate-500">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
          <p>
            <span className="font-medium text-navy">Ranking:</span> in-stock offers are
            ordered by total landed cost (item price plus shipping); out-of-stock offers
            always appear last. Seller scores never change the price order.{" "}
            {meta.isFallback
              ? "Sample data shown."
              : `Live prices come from Google Shopping (UAE) and can be cached for up to ${PRICE_CACHE_TTL_HOURS} hours — confirm the final price on the retailer's page.`}
          </p>
        </div>
      </section>

      <TrustSheet
        offer={trustOffer}
        productName={product.name}
        open={trustOffer !== null}
        onOpenChange={(open) => {
          if (!open) setTrustOffer(null);
        }}
      />
      <DealDialog
        offer={dealOffer}
        product={product}
        open={dealOffer !== null}
        onOpenChange={(open) => {
          if (!open) setDealOffer(null);
        }}
      />
      <ReportIssueDialog
        offer={reportOffer}
        productName={product.name}
        open={reportOffer !== null}
        onOpenChange={(open) => {
          if (!open) setReportOffer(null);
        }}
      />
    </div>
  );
}
