"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  SearchX,
  ShieldCheck,
  Star,
  Tag,
  Truck,
} from "lucide-react";

import { DealDialog } from "@/components/comparison/deal-dialog";
import { TrustSheet } from "@/components/comparison/trust-sheet";
import { ProductVisual } from "@/components/product-visual";
import { StoreLogo } from "@/components/store-logo";
import { WishlistButton } from "@/components/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  formatAED,
  lowestOffer,
  priceRange,
  shippingLabel,
  stores,
  totalCost,
  updatedLabel,
  type Condition,
  type Offer,
  type Product,
} from "@/lib/data";
import { cn } from "@/lib/utils";

type SortKey = "price" | "rating";
type ConditionFilter = "all" | Condition;

function ConditionBadge({ condition }: { condition: Condition }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 rounded-full border px-2 py-0 text-[10px] font-semibold",
        condition === "New"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-amber-200 bg-amber-50 text-amber-700",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          condition === "New" ? "bg-emerald-500" : "bg-amber-500",
        )}
      />
      {condition}
    </Badge>
  );
}

export function ProductComparison({ product }: { product: Product }) {
  const [sort, setSort] = useState<SortKey>("price");
  const [freeOnly, setFreeOnly] = useState(false);
  const [condition, setCondition] = useState<ConditionFilter>("all");
  const [trustOffer, setTrustOffer] = useState<Offer | null>(null);
  const [dealOffer, setDealOffer] = useState<Offer | null>(null);

  const best = lowestOffer(product);
  const range = priceRange(product);
  const freeCount = product.offers.filter((offer) => offer.shipping === 0).length;
  const filtersActive = freeOnly || condition !== "all";

  const visibleOffers = useMemo(() => {
    const filtered = product.offers.filter(
      (offer) =>
        (!freeOnly || offer.shipping === 0) &&
        (condition === "all" || offer.condition === condition),
    );
    return [...filtered].sort((a, b) =>
      sort === "price"
        ? totalCost(a) - totalCost(b)
        : b.seller.score - a.seller.score || totalCost(a) - totalCost(b),
    );
  }, [product.offers, freeOnly, condition, sort]);

  const visibleTotals = visibleOffers.map(totalCost);
  const visibleMin = visibleTotals.length ? Math.min(...visibleTotals) : 0;
  const visibleMax = visibleTotals.length ? Math.max(...visibleTotals) : 0;

  const resetFilters = () => {
    setFreeOnly(false);
    setCondition("all");
    setSort("price");
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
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
        <ProductVisual
          icon={product.icon}
          label="Sample product image"
          className="aspect-[4/3] w-full sm:aspect-[16/10] lg:aspect-auto lg:h-full lg:min-h-[320px]"
          iconClassName="size-24"
        />

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="border-0 bg-electric-soft text-[11px] font-semibold text-electric">
              {product.category}
            </Badge>
            <Badge
              variant="outline"
              className="border-line bg-white text-[10px] font-medium text-slate-500"
            >
              Sample data · UAE
            </Badge>
          </div>

          <h1 className="mt-3 text-2xl font-semibold tracking-tight text-navy sm:text-[2rem] sm:leading-tight">
            {product.name}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{product.blurb}</p>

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

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1 font-semibold text-navy">
              <Star className="size-4 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
            <span>{product.reviews.toLocaleString("en-US")} verified buyer ratings</span>
            <span className="text-slate-300">·</span>
            <span>{product.offers.length} UAE stores compared</span>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4 rounded-xl border border-line bg-mist/60 p-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Lowest total landed cost
              </p>
              <p className="mt-0.5 text-3xl font-semibold tracking-tight text-navy tabular-nums">
                {formatAED(range.min)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                At {stores[best.store].name} · sold by {best.seller.name} · {best.condition}
              </p>
            </div>
            <div className="text-left text-xs text-slate-500 sm:text-right">
              <p>
                Price range{" "}
                <span className="font-semibold text-navy">
                  {formatAED(range.min)} – {formatAED(range.max)}
                </span>
              </p>
              <p className="mt-0.5">
                {freeCount} of {product.offers.length} offers ship free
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

      <section id="offers" className="mt-8 scroll-mt-24">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-navy sm:text-2xl">
              Compare {product.offers.length} retailer offers
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {sort === "price"
                ? "Sorted by lowest total landed cost — shipping included."
                : "Sorted by highest ShopTrust seller rating."}
            </p>
          </div>
          <span className="rounded-full border border-line bg-mist px-2.5 py-1 text-[11px] font-medium text-slate-500">
            Sample data · AED · UAE
          </span>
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
                    { key: "price", label: "Lowest total price", icon: Tag },
                    { key: "rating", label: "Highest seller rating", icon: Star },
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
                    <span className="sm:hidden">
                      {option.key === "price" ? "Price" : "Rating"}
                    </span>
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

          <div className="grid gap-3 border-b border-line bg-mist/40 p-3.5 sm:grid-cols-3 sm:p-4">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-white text-electric ring-1 ring-line">
                <Tag className="size-4" />
              </span>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-slate-500">
                  Best total
                </p>
                <p className="text-sm font-semibold tabular-nums text-navy">
                  {visibleOffers.length ? formatAED(visibleMin) : "—"}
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
                  {visibleOffers.filter((offer) => offer.shipping === 0).length} of{" "}
                  {visibleOffers.length || product.offers.length} shown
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
                  {visibleOffers.length
                    ? `${formatAED(visibleMax - visibleMin)} vs highest offer`
                    : "—"}
                </p>
              </div>
            </div>
          </div>

          {visibleOffers.length > 0 ? (
            <ul className="divide-y divide-line">
              {visibleOffers.map((offer) => {
                const store = stores[offer.store];
                const total = totalCost(offer);
                const isBest = total === visibleMin;

                return (
                  <li
                    key={offer.id}
                    className={cn("relative p-4 sm:p-5", isBest && "bg-electric-soft/25")}
                  >
                    {isBest ? (
                      <span className="absolute right-4 top-0 -translate-y-1/2 rounded-full bg-electric px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white shadow-sm">
                        Lowest total
                      </span>
                    ) : null}

                    <div className="grid gap-4 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,0.95fr)_auto] lg:items-center">
                      <div className="flex items-start gap-3">
                        <StoreLogo storeKey={offer.store} />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-semibold text-navy">{store.name}</p>
                            <ConditionBadge condition={offer.condition} />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            Sold by {offer.seller.name} · {offer.seller.fulfilment}
                          </p>

                          <button
                            type="button"
                            onClick={() => setTrustOffer(offer)}
                            aria-label={`Verify ${store.name} seller trust`}
                            className="mt-2 inline-flex flex-wrap items-center gap-1.5 rounded-full border border-blue-100 bg-electric-soft px-2.5 py-1 text-[11px] font-semibold text-electric transition-colors hover:border-electric/40 hover:bg-blue-100"
                          >
                            <ShieldCheck className="size-3.5" />
                            ShopTrust {offer.seller.score}
                            <span className="hidden font-normal text-blue-700/80 sm:inline">
                              · {offer.seller.trustpilot.toFixed(1)}★ (
                              {offer.seller.reviews.toLocaleString("en-US")} reviews)
                            </span>
                            <span className="underline underline-offset-2">
                              Verify seller
                            </span>
                            <ChevronRight className="size-3" />
                          </button>

                          <p className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-400">
                            <RefreshCw className="size-3" />
                            Sample data · {updatedLabel(offer.updatedMinutes)}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-lg border border-line/70 bg-mist/70 p-3">
                        <dl className="space-y-1 text-xs text-slate-600">
                          <div className="flex items-center justify-between gap-3">
                            <dt>Base price (AED)</dt>
                            <dd className="font-medium tabular-nums text-navy">
                              {formatAED(offer.basePrice)}
                            </dd>
                          </div>
                          <div className="flex items-center justify-between gap-3">
                            <dt>Shipping (AED)</dt>
                            <dd
                              className={cn(
                                "font-medium tabular-nums",
                                offer.shipping === 0 ? "text-emerald-600" : "text-navy",
                              )}
                            >
                              {shippingLabel(offer.shipping)}
                            </dd>
                          </div>
                          <div className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-2">
                            <dt className="text-[11px] font-semibold uppercase tracking-wide text-navy-muted">
                              Total landed cost (AED)
                            </dt>
                            <dd className="text-base font-semibold tabular-nums text-navy">
                              {formatAED(total)}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="flex flex-col gap-1.5 lg:w-40">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-600">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          {offer.stock}
                        </span>
                        <Button
                          type="button"
                          onClick={() => setDealOffer(offer)}
                          className="h-9 w-full gap-1.5 rounded-lg bg-electric text-xs font-semibold text-white hover:bg-electric-dark"
                        >
                          View Deal <ArrowUpRight className="size-3.5" />
                        </Button>
                        <p className="text-center text-[10px] text-slate-400">
                          Opens redirect preview
                        </p>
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
                Try allowing paid shipping or selecting all conditions to see every sample
                offer for this model.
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
            <span className="font-semibold text-navy">How ranking works:</span> offers are
            ordered by total landed cost (base price plus shipping). Seller scores are shown
            for trust only and never change the price order. Sample data for demonstration.
          </p>
        </div>
      </section>

      <TrustSheet
        offer={trustOffer}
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
    </div>
  );
}
