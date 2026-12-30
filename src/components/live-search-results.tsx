"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Info, Loader2, SearchX } from "lucide-react";

import { LiveStatusBadge } from "@/components/comparison/live-status-badge";
import { WarrantyBadge } from "@/components/offer-badges";
import { ProductCard } from "@/components/product-card";
import { StoreLogo } from "@/components/store-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  categories,
  formatAED,
  productViews,
  searchProductViews,
  shippingLabel,
  totalCost,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";
import type {
  CompareResponse,
  OfferWithStore,
  ProductWithOffers,
} from "@/types/pricely";

function CategoryPills({
  query,
  category,
}: {
  query: string;
  category: string;
}) {
  const buildHref = (nextCategory?: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextCategory) params.set("category", nextCategory);
    const suffix = params.toString();
    return suffix ? `/search?${suffix}` : "/search";
  };

  return (
    <div className="mt-6 flex flex-wrap items-center gap-2">
      <Link
        href={buildHref()}
        className={cn(
          "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
          !category
            ? "border-navy bg-navy text-white"
            : "border-line bg-white text-slate-600 hover:border-slate-300 hover:text-navy",
        )}
      >
        All categories
      </Link>
      {categories.map((item) => (
        <Link
          key={item.name}
          href={buildHref(item.name)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors",
            category === item.name
              ? "border-navy bg-navy text-white"
              : "border-line bg-white text-slate-600 hover:border-slate-300 hover:text-navy",
          )}
        >
          {item.name}
        </Link>
      ))}
      <Badge
        variant="outline"
        className="ml-auto border-line bg-white text-[10px] font-medium text-slate-500"
      >
        Ranked by lowest total
      </Badge>
    </div>
  );
}

function SearchResultsSkeleton({ query }: { query: string }) {
  return (
    <div className="mt-6">
      <div className="flex items-center gap-2 rounded-md border border-blue-100 bg-mist px-4 py-3 text-xs font-medium text-electric-dark">
        <Loader2 className="size-3.5 animate-spin" />
        Fetching live UAE prices for “{query}” — checking our {PRICE_CACHE_TTL_HOURS}-hour cache first…
      </div>
      <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div
            key={index}
            className="rounded-lg border border-line bg-white p-4"
          >
            <Skeleton className="aspect-square w-full rounded-md" />
            <div className="mt-4 flex justify-between">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-12" />
            </div>
            <Skeleton className="mt-3 h-5 w-4/5" />
            <Skeleton className="mt-3 h-3 w-full" />
            <div className="mt-5 flex items-end justify-between">
              <div>
                <Skeleton className="h-3 w-20" />
                <Skeleton className="mt-2 h-7 w-28" />
              </div>
              <Skeleton className="h-3 w-16" />
            </div>
            <Skeleton className="mt-3 h-5 w-40 rounded-full" />
            <Skeleton className="mt-4 h-9 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  );
}

function EmptyState({
  title,
  body,
  category,
  query,
}: {
  title: string;
  body: string;
  category: string;
  query: string;
}) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  const clearHref = params.toString() ? `/search?${params.toString()}` : "/search";
  return (
    <div className="mt-6 rounded-lg border border-dashed border-line bg-white px-6 py-16 text-center">
      <span className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-500">
        <SearchX className="size-6" />
      </span>
      <h2 className="mt-4 text-base font-semibold text-navy">{title}</h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
        {body}
      </p>
      <Button
        asChild
        variant="outline"
        className="mt-5 border-line bg-white text-navy hover:bg-mist"
      >
        <Link href={category ? clearHref : "/search"}>
          {category ? "Clear category filter" : "Clear search"}
        </Link>
      </Button>
    </div>
  );
}

function LiveOffersPreview({
  product,
  offers,
  query,
}: {
  product: ProductWithOffers;
  offers: OfferWithStore[];
  query: string;
}) {
  const sorted = [...offers].sort((a, b) => totalCost(a) - totalCost(b));
  const top = sorted.slice(0, 6);
  const href = `/product/${product.slug}?q=${encodeURIComponent(query)}`;

  return (
    <div className="overflow-hidden rounded-lg border border-line bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <div>
          <p className="text-sm font-semibold text-navy">
            {sorted.length} live UAE offer{sorted.length === 1 ? "" : "s"}
          </p>
          <p className="text-[11px] text-slate-500">
            Total landed cost (price + shipping), lowest first
          </p>
        </div>
        <span className="rounded-full border border-line bg-mist px-2.5 py-1 text-[10px] font-medium text-slate-500">
          Live snapshot
        </span>
      </div>
      <ul className="divide-y divide-line">
        {top.map((offer, index) => (
          <li key={offer.id}>
            <Link
              href={href}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-mist/60"
            >
              <span className="w-5 shrink-0 text-center text-[11px] font-semibold text-slate-500">
                {index + 1}
              </span>
              <StoreLogo store={offer.store} className="size-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-navy">{offer.store.name}</p>
                <div className="mt-1 flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      "rounded-full border px-1.5 py-0 text-[10px] font-medium",
                      offer.condition === "New"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : "border-amber-200 bg-amber-50 text-amber-700",
                    )}
                  >
                    {offer.condition}
                  </span>
                  <WarrantyBadge warranty={offer.warrantyType} compact />
                  <span className="text-[10px] text-slate-500">
                    {offer.shippingAed === 0
                      ? "Free shipping"
                      : `+ ${shippingLabel(offer.shippingAed)} shipping`}
                  </span>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-sm font-semibold tabular-nums text-navy">
                  {formatAED(totalCost(offer))}
                </p>
                <p className="text-[10px] text-slate-500">total</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <div className="border-t border-line bg-mist/40 px-4 py-3">
        <Button
          asChild
          className="h-9 w-full gap-1.5 rounded-lg bg-electric-dark text-xs font-semibold text-white hover:bg-electric-dark"
        >
          <Link href={href}>
            Compare all {sorted.length} offers <ArrowRight className="size-3.5" />
          </Link>
        </Button>
      </div>
    </div>
  );
}

export function LiveSearchResults({
  query,
  category,
}: {
  query: string;
  category: string;
}) {
  const [data, setData] = useState<CompareResponse | null>(null);
  const [loading, setLoading] = useState(Boolean(query.trim()));
  const [requestFailed, setRequestFailed] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setData(null);
      setLoading(false);
      setRequestFailed(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setRequestFailed(false);

    fetch(`/api/compare?q=${encodeURIComponent(query.trim())}`, {
      cache: "no-store",
    })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<CompareResponse>;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch(() => {
        if (!cancelled) setRequestFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [query]);

  const trimmed = query.trim();
  const categoryResults = productViews.filter(
    (product) => !category || product.category === category,
  );

  if (!trimmed) {
    return (
      <>
        <CategoryPills query={query} category={category} />
        {categoryResults.length > 0 ? (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {categoryResults.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No comparisons in this category yet"
            body="This category has no models in the current catalogue yet. Try another category, or search any product, brand, model or pasted store link above."
            category={category}
            query={query}
          />
        )}
      </>
    );
  }

  if (loading) {
    return (
      <>
        <CategoryPills query={query} category={category} />
        <SearchResultsSkeleton query={trimmed} />
      </>
    );
  }

  const liveMode =
    !requestFailed && data !== null && !data.isFallback && Boolean(data.product) && data.offers.length > 0;

  if (liveMode && data && data.product) {
    const liveProduct: ProductWithOffers = { ...data.product, offers: data.offers };
    const categoryMatches = !category || liveProduct.category === category;

    return (
      <>
        <CategoryPills query={query} category={category} />
        <div className="mt-4 flex flex-wrap items-center gap-2 rounded-md border border-line bg-white px-4 py-3">
          <LiveStatusBadge
            meta={{
              source: data.source === "cache" ? "cache" : "live",
              isFallback: false,
              fetchedAt: data.fetchedAt,
              query: trimmed,
            }}
          />
          <span className="text-xs text-slate-500">
            “{trimmed}” · {liveProduct.offers.length} UAE offer
            {liveProduct.offers.length === 1 ? "" : "s"} · shipping included
          </span>
        </div>

        {categoryMatches ? (
          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
            <ProductCard product={liveProduct} query={trimmed} />
            <LiveOffersPreview
              product={liveProduct}
              offers={liveProduct.offers}
              query={trimmed}
            />
          </div>
        ) : (
          <EmptyState
            title={`No live ${category} match for “${trimmed}”`}
            body="We found live UAE offers, but this result belongs to another category. Clear the category filter to see it."
            category={category}
            query={trimmed}
          />
        )}
      </>
    );
  }

  /* Step C — fallback to the sample catalogue ------------------------------- */
  const fallbackResults = searchProductViews(trimmed).filter(
    (product) => !category || product.category === category,
  );

  return (
    <>
      <CategoryPills query={query} category={category} />
      <div className="mt-4 flex items-start gap-2 rounded-md border border-line bg-mist/60 px-4 py-3 text-[11px] leading-relaxed text-slate-500">
        <Info className="mt-0.5 size-3.5 shrink-0 text-slate-500" />
        <span>
          <span className="font-semibold text-navy">Sample demo data.</span>{" "}
          {requestFailed
            ? "Live UAE prices are temporarily unavailable, so results below come from Pricely's bundled sample catalogue."
            : "Live UAE prices aren't connected yet, so results below come from Pricely's bundled sample catalogue."}
        </span>
      </div>

      {fallbackResults.length > 0 ? (
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {fallbackResults.map((product) => (
            <ProductCard key={product.slug} product={product} query={trimmed} />
          ))}
        </div>
      ) : (
        <EmptyState
          title="No matching models in the sample catalogue"
          body="The live feed couldn't be reached and the sample catalogue has no match for this query. Search any product, brand, model or paste a store link — try a different spelling or clear your filters."
          category={category}
          query={trimmed}
        />
      )}
    </>
  );
}
