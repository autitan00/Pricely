"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronRight,
  Flag,
  Info,
  PackageX,
  RefreshCw,
  RotateCcw,
  SearchX,
  ShieldCheck,
  Star,
  Tag,
  TrendingDown,
  Truck,
} from "lucide-react";

import { DealDialog } from "@/components/comparison/deal-dialog";
import { LiveStatusBadge } from "@/components/comparison/live-status-badge";
import { ReportIssueDialog } from "@/components/comparison/report-issue-dialog";
import { TrustSheet } from "@/components/comparison/trust-sheet";
import {
  ConditionBadge,
  StoreTypeBadge,
  WarrantyBadge,
} from "@/components/offer-badges";
import { PriceHistoryCard } from "@/components/price-history-card";
import { ProductVisual } from "@/components/product-visual";
import { JsonLd } from "@/components/seo/json-ld";
import { StoreLogo } from "@/components/store-logo";
import { TargetPriceAlert } from "@/components/target-price-alert";
import { WishlistButton } from "@/components/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  formatAED,
  lowestOffer,
  offerVerificationLabel,
  shippingLabel,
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
  SortKey,
  StoreScope,
} from "@/types/pricely";
import { cn } from "@/lib/utils";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";

const DEFAULT_META: ComparisonMeta = {
  source: "fallback",
  isFallback: true,
  fetchedAt: null,
};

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
  const [sort, setSort] = useState<SortKey>("price");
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
  const filtersActive =
    freeOnly || condition !== "all" || scope !== "all";
  const hasRatedSellers = product.offers.some((offer) => offer.shopTrust.verified);
  const effectiveSort: SortKey = hasRatedSellers ? sort : "price";

  const visibleOffers = useMemo(() => {
    const filtered = product.offers.filter(
      (offer) =>
        (scope === "all" || offer.storeType !== "Independent Store") &&
        (!freeOnly || offer.shippingAed === 0) &&
        (condition === "all" || offer.condition === condition),
    );
    return [...filtered].sort((a, b) => {
      // Out-of-stock offers always sink to the bottom, regardless of price.
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      if (effectiveSort === "price") return totalCost(a) - totalCost(b);
      return (
        b.shopTrust.score - a.shopTrust.score || totalCost(a) - totalCost(b)
      );
    });
  }, [product.offers, scope, freeOnly, condition, effectiveSort]);

  const inStockVisible = visibleOffers.filter((offer) => offer.inStock);
  const visibleTotals = inStockVisible.map(totalCost);
  const bestVisible = inStockVisible.length
    ? Math.min(...visibleTotals)
    : 0;
  const savingVisible = inStockVisible.length
    ? Math.max(...visibleTotals) - bestVisible
    : 0;
  const bestVisibleId = inStockVisible.find(
    (offer) => totalCost(offer) === bestVisible,
  )?.id;

  const resetFilters = () => {
    setScope("all");
    setFreeOnly(false);
    setCondition("all");
    setSort("price");
  };

  const productSchema = meta.isFallback ? null : liveProductSchema(product);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      {productSchema ? <JsonLd data={productSchema} /> : null}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-slate-500"
      >
        <Link href="/" className="transition-colors hover:text-navy">
          Home
        </Link>
        <ChevronRight className="size-3 text-slate-300" />
        <Link
          href={`/search?category=${encodeURIComponent(product.category)}`}
          className="transition-colors hover:text-navy"
        >
          {product.category}
        </Link>
        <ChevronRight className="size-3 text-slate-300" />
        <span className="truncate text-slate-400">{product.name}</span>
      </nav>

      <div className="mt-4 grid gap-7 rounded-2xl border border-line bg-white p-5 sm:p-7 lg:grid-cols-[minmax(0,380px)_1fr] lg:gap-9">
        <div className="rounded-2xl border border-line bg-mist/40 p-3 sm:p-4">
          <ProductVisual
            icon={product.icon}
            imageUrl={product.imageUrl}
            label={product.isLive ? undefined : "Sample photo"}
            className="aspect-[4/3] w-full rounded-xl sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[320px]"
            imageClassName="p-6 sm:p-8"
            iconClassName="size-24"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-electric-soft text-[11px] font-semibold text-electric">
              {product.category}
            </Badge>
            <LiveStatusBadge meta={meta} />
          </div>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-navy sm:text-[2rem] sm:leading-tight">
            {product.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.blurb}</p>

          {product.isLive ? (
            <p className="mt-3 flex items-start gap-2 rounded-lg border border-blue-100 bg-electric-soft px-3 py-2 text-[11px] leading-relaxed text-navy-muted">
              <Info className="mt-0.5 size-3.5 shrink-0 text-electric" />
              <span>
                <span className="font-semibold text-navy">Live UAE shopping result.</span>{" "}
                Confirm the exact model, storage, colour and region on the retailer&apos;s
                page before buying.
              </span>
            </p>
          ) : (
            <dl className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 rounded-lg border border-line bg-mist/60 px-3 py-2 text-xs">
              <div className="flex items-baseline gap-1.5">
                <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Exact model
                </dt>
                <dd className="font-mono text-[11px] font-semibold text-navy">
                  {product.exactModelNumber}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  GTIN
                </dt>
                <dd className="font-mono text-[11px] font-medium text-slate-600">
                  {product.gtinBarcode}
                </dd>
              </div>
              <div className="flex items-baseline gap-1.5">
                <dt className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                  Brand
                </dt>
                <dd className="text-[11px] font-medium text-slate-600">{product.brand}</dd>
              </div>
            </dl>
          )}

          {product.specs.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-1.5">
              {product.specs.map((spec) => (
                <span
                  key={spec}
                  className="rounded-full border border-line bg-mist px-2.5 py-1 text-[11px] font-medium text-slate-600"
                >
                  {spec}
                </span>
              ))}
            </div>
          ) : null}

          {product.isLive ? (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                <span className="size-1.5 rounded-full bg-emerald-500" />
                Live UAE feed
              </span>
              <span>Google Shopping · gl=ae · AED</span>
              <span className="text-slate-300">·</span>
              <span>{product.offers.length} retailer offers compared</span>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1 font-semibold text-navy">
                <Star className="size-4 fill-amber-400 text-amber-400" />
                {product.rating.toFixed(1)}
              </span>
              <span>{product.reviewCount.toLocaleString("en-US")} verified buyer ratings</span>
              <span className="text-slate-300">·</span>
              <span>{product.offers.length} UAE stores compared</span>
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-line bg-mist/60 p-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Lowest in-stock total
              </p>
              <p className="mt-0.5 text-3xl font-semibold tracking-tight text-navy tabular-nums">
                {formatAED(totalCost(best))}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                At {best.store.name} · sold by {best.shopTrust.sellerName}
                <WarrantyBadge warranty={best.warrantyType} compact />
              </p>
            </div>
            <div className="text-left text-xs text-slate-500 sm:text-right">
              <p>
                {outOfStockCount} of {product.offers.length} offers currently out of stock
              </p>
              <p className="mt-0.5">
                {freeCount} ship free · {authorizedCount} authorized &amp; major stores
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <WishlistButton slug={product.slug} name={product.name} />
            <Button
              asChild
              variant="outline"
              className="h-10 rounded-lg border-line bg-white px-4 text-sm font-medium text-navy shadow-none hover:bg-mist"
            >
              <a href="#offers">Compare {product.offers.length} offers</a>
            </Button>
          </div>
        </div>
      </div>

      <section
        aria-label="Price history and target price alert"
        className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]"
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
            <h2 className="text-xl font-semibold tracking-tight text-navy sm:text-2xl">
              Compare {product.offers.length} retailer offers
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {effectiveSort === "price"
                ? "Sorted by lowest total landed cost — out-of-stock offers always last."
                : "Sorted by highest ShopTrust seller rating — out-of-stock offers always last."}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {priceChange ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
                  priceChange.direction === "dropped"
                    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                    : "border-amber-200 bg-amber-50 text-amber-700",
                )}
              >
                <TrendingDown className="size-3" />
                {priceChange.direction === "dropped"
                  ? `Price dropped ${formatAED(Math.abs(priceChange.deltaAed))} since last check`
                  : `Price rose ${formatAED(Math.abs(priceChange.deltaAed))} since last check`}
              </span>
            ) : null}
            <LiveStatusBadge meta={meta} />
          </div>
        </div>

        <div className="mt-4 overflow-hidden rounded-2xl border border-line bg-white">
          <div className="flex flex-wrap items-center gap-2 border-b border-line p-3.5 sm:p-4">
            <div className="flex items-center gap-2">
              <span className="hidden text-xs font-medium text-slate-500 sm:inline">
                Sort by
              </span>
              <div
                role="group"
                aria-label="Sort offers"
                className="flex rounded-lg border border-line bg-white p-0.5"
              >
                {(
                  [
                    { key: "price", label: "Lowest total price", short: "Price", icon: Tag },
                    ...(hasRatedSellers
                      ? [
                          {
                            key: "rating",
                            label: "Highest seller rating",
                            short: "Rating",
                            icon: Star,
                          } as const,
                        ]
                      : []),
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setSort(option.key)}
                    aria-pressed={sort === option.key}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors",
                      sort === option.key
                        ? "bg-navy text-white"
                        : "text-slate-600 hover:bg-mist hover:text-navy",
                    )}
                  >
                    <option.icon className="size-3.5" />
                    <span className="hidden sm:inline">{option.label}</span>
                    <span className="sm:hidden">{option.short}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="flex h-9 cursor-pointer select-none items-center gap-2 rounded-lg border border-line bg-white px-3 text-xs font-medium text-slate-600 transition-colors hover:bg-mist">
              <Checkbox
                checked={freeOnly}
                onCheckedChange={(value) => setFreeOnly(Boolean(value))}
              />
              Free shipping
            </label>

            <div
              role="group"
              aria-label="Filter by condition"
              className="flex rounded-lg border border-line bg-white p-0.5"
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
                    "h-8 rounded-md px-2.5 text-xs font-medium transition-colors",
                    condition === option.key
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
                className="h-9 gap-1.5 px-2.5 text-xs font-medium text-slate-500 hover:bg-mist hover:text-navy"
              >
                <RotateCcw className="size-3.5" />
                Reset
              </Button>
            ) : null}

            <span className="ml-auto text-xs text-slate-500">
              {visibleOffers.length} of {product.offers.length} offers
            </span>
          </div>

          <div className="border-b border-line bg-mist/40 px-3.5 py-3 sm:px-4">
            <div
              role="group"
              aria-label="Store scope"
              className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex w-full shrink-0 rounded-lg border border-line bg-white p-0.5 sm:w-auto">
                {(
                  [
                    {
                      key: "all",
                      label: "All verified stores",
                      hint: "Incl. independent shops",
                    },
                    {
                      key: "authorized",
                      label: "Authorized & major only",
                      hint: "Excludes independents",
                    },
                  ] as const
                ).map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setScope(option.key)}
                    aria-pressed={scope === option.key}
                    className={cn(
                      "flex min-w-0 flex-1 flex-col items-start gap-0.5 rounded-md px-3 py-1.5 text-left transition-colors sm:flex-none",
                      scope === option.key
                        ? "bg-navy text-white"
                        : "text-slate-600 hover:bg-mist hover:text-navy",
                    )}
                  >
                    <span className="whitespace-nowrap text-xs font-semibold">
                      {option.label}
                    </span>
                    <span
                      className={cn(
                        "whitespace-nowrap text-[10px]",
                        scope === option.key ? "text-slate-300" : "text-slate-400",
                      )}
                    >
                      {option.hint}
                    </span>
                  </button>
                ))}
              </div>
              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <Info className="size-3.5 shrink-0 text-slate-400" />
                Independent shops can be cheaper — check the warranty badge before buying.
              </p>
            </div>
          </div>

          <div className="grid gap-3 border-b border-line bg-mist/40 p-3.5 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-electric ring-1 ring-line">
                <Tag className="size-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">
                  Best in-stock total
                </p>
                <p className="text-sm font-semibold tabular-nums text-navy">
                  {inStockVisible.length ? formatAED(bestVisible) : "—"}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-emerald-600 ring-1 ring-line">
                <Truck className="size-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">
                  Free shipping
                </p>
                <p className="text-sm font-semibold text-navy">
                  {visibleOffers.filter((offer) => offer.shippingAed === 0).length} of{" "}
                  {visibleOffers.length || product.offers.length} shown
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-slate-600 ring-1 ring-line">
                <PackageX className="size-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">
                  In stock now
                </p>
                <p className="text-sm font-semibold text-navy">
                  {inStockVisible.length} of {visibleOffers.length || product.offers.length}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-amber-600 ring-1 ring-line">
                <ShieldCheck className="size-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">
                  Potential saving
                </p>
                <p className="text-sm font-semibold tabular-nums text-navy">
                  {inStockVisible.length
                    ? `${formatAED(savingVisible)} vs highest`
                    : "—"}
                </p>
              </div>
            </div>
          </div>

          {visibleOffers.length > 0 ? (
            <ul className="divide-y divide-line">
              {visibleOffers.map((offer) => {
                const total = totalCost(offer);
                const isBest = offer.inStock && offer.id === bestVisibleId;

                return (
                  <li
                    key={offer.id}
                    className={cn(
                      "relative p-4 sm:p-5",
                      isBest && "bg-electric-soft/25",
                      !offer.inStock && "bg-mist/50",
                    )}
                  >
                    {isBest ? (
                      <span className="absolute right-4 top-0 -translate-y-1/2 rounded-full bg-electric px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm">
                        Lowest total
                      </span>
                    ) : null}

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.95fr)_auto] lg:items-center">
                      <div className="flex items-start gap-3">
                        <StoreLogo
                          store={offer.store}
                          className={cn(!offer.inStock && "opacity-60 grayscale")}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p
                              className={cn(
                                "text-sm font-semibold",
                                offer.inStock ? "text-navy" : "text-slate-500",
                              )}
                            >
                              {offer.store.name}
                            </p>
                            <ConditionBadge condition={offer.condition} />
                            {offer.inStock ? null : (
                              <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2 py-0 text-[10px] font-semibold text-red-600">
                                <PackageX className="size-3" />
                                Out of stock
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            Sold by {offer.shopTrust.sellerName} ·{" "}
                            {offer.shopTrust.fulfilment}
                          </p>

                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            <StoreTypeBadge storeType={offer.storeType} />
                            <WarrantyBadge warranty={offer.warrantyType} />
                            {offer.vatIncluded ? (
                              <span className="text-[10px] font-medium text-slate-400">
                                VAT included
                              </span>
                            ) : (
                              <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0 text-[10px] font-semibold text-orange-700">
                                + VAT
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => setTrustOffer(offer)}
                            aria-label={`Verify ${offer.store.name} seller trust`}
                            className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-blue-100 bg-electric-soft px-2.5 py-1 text-[11px] font-semibold text-electric transition-colors hover:border-electric/40 hover:bg-blue-100"
                          >
                            <ShieldCheck className="size-3.5" />
                            {offer.shopTrust.verified ? (
                              <>
                                ShopTrust {offer.shopTrust.score}
                                <span className="hidden font-normal text-blue-700/80 sm:inline">
                                  · {offer.shopTrust.trustpilotRating.toFixed(1)}★ (
                                  {offer.shopTrust.reviewCount.toLocaleString("en-US")}{" "}
                                  reviews)
                                </span>
                                <span className="underline underline-offset-2">
                                  Verify seller
                                </span>
                              </>
                            ) : (
                              <>
                                Not yet scored
                                <span className="underline underline-offset-2">
                                  Check seller on Trustpilot
                                </span>
                              </>
                            )}
                            <ChevronRight className="size-3" />
                          </button>

                          <p className="mt-1.5 flex flex-wrap items-center gap-1 text-[11px] text-slate-400">
                            <RefreshCw className="size-3" />
                            {offerVerificationLabel(offer)}
                          </p>
                        </div>
                      </div>

                      <div
                        className={cn(
                          "rounded-lg border p-3",
                          offer.inStock
                            ? "border-line/70 bg-mist/70"
                            : "border-line/60 bg-white/60",
                        )}
                      >
                        <dl className="space-y-1 text-xs text-slate-600">
                          <div className="flex items-center justify-between gap-3">
                            <dt>Base price (AED)</dt>
                            <dd
                              className={cn(
                                "font-medium tabular-nums",
                                offer.inStock ? "text-navy" : "text-slate-500",
                              )}
                            >
                              {formatAED(offer.basePriceAed)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <dt>Shipping (AED)</dt>
                            <dd
                              className={cn(
                                "font-medium tabular-nums",
                                offer.shippingAed === 0
                                  ? "text-emerald-600"
                                  : offer.inStock
                                    ? "text-navy"
                                    : "text-slate-500",
                              )}
                            >
                              {shippingLabel(offer.shippingAed)}
                            </dd>
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-2">
                            <dt className="text-[11px] font-semibold uppercase tracking-wide text-navy-muted">
                              Total landed cost (AED)
                            </dt>
                            <dd
                              className={cn(
                                "text-base font-semibold tabular-nums",
                                offer.inStock ? "text-navy" : "text-slate-500 line-through",
                              )}
                            >
                              {formatAED(total)}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="flex flex-col gap-1.5 lg:w-40">
                        {offer.inStock ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                            <span className="size-1.5 rounded-full bg-emerald-500" />
                            In stock
                          </span>
                        ) : (
                          <span className="inline-flex items-start gap-1.5 text-[11px] font-medium text-red-600">
                            <AlertTriangle className="mt-px size-3 shrink-0" />
                            <span>{offer.stockNote ?? "Out of stock"}</span>
                          </span>
                        )}

                        <Button
                          type="button"
                          onClick={() => setDealOffer(offer)}
                          disabled={!offer.inStock}
                          className={cn(
                            "h-auto min-h-9 w-full gap-1.5 whitespace-normal rounded-lg px-2 py-2 text-center text-xs font-semibold leading-tight",
                            offer.inStock
                              ? "bg-electric text-white hover:bg-electric-dark"
                              : "bg-slate-200 text-slate-500",
                          )}
                        >
                          {offer.inStock ? (
                            <>
                              {offer.isSearchLink
                                ? `Search on ${offer.store.name}${
                                    meta.isFallback || !offer.isLive
                                      ? " (demo link)"
                                      : ""
                                  }`
                                : "Go to Product Page"}{" "}
                              <ArrowUpRight className="size-3.5 shrink-0" />
                            </>
                          ) : (
                            "Out of stock"
                          )}
                        </Button>

                        <button
                          type="button"
                          onClick={() => setReportOffer(offer)}
                          className="inline-flex items-center justify-center gap-1 text-[10px] font-medium text-slate-400 underline-offset-2 transition-colors hover:text-amber-600 hover:underline"
                        >
                          <Flag className="size-3" />
                          Report wrong price or issue
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="px-6 py-14 text-center">
              <span className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400">
                <SearchX className="size-6" />
              </span>
              <p className="mt-4 text-sm font-semibold text-navy">
                No offers match these filters
              </p>
              <p className="mx-auto mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
                {meta.isFallback
                  ? "Try allowing independent stores, paid shipping or all conditions to see every sample offer for this model."
                  : "Try clearing the store scope, free-shipping or condition filters to see every live offer for this model."}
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
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-xl border border-line bg-mist/50 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-electric" />
          <p>
            <span className="font-semibold text-navy">How ranking works:</span> in-stock
            offers are ordered by total landed cost (base price plus shipping); out-of-stock
            offers always appear last regardless of price. Seller scores are shown for trust
            only and never change the price order.{" "}
            {meta.isFallback
              ? "Sample data for demonstration."
              : `Live prices come from Google Shopping (UAE) and are cached for up to ${PRICE_CACHE_TTL_HOURS} hours — confirm the final price on the retailer's page.`}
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
