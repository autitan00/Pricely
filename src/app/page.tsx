import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { StoreWordmark } from "@/components/store-logo";
import { ProductGlyph, ProductVisual } from "@/components/product-visual";
import { SearchBar } from "@/components/search-bar";
import { JsonLd } from "@/components/seo/json-ld";
import {
  categories,
  formatAED,
  getProductView,
  lowestTotal,
  priceRange,
  productViews,
  totalCost,
  trendingProducts,
} from "@/lib/mock-data";
import { getRecentlyComparedLiveProducts } from "@/lib/live-prices";
import { homepageSchema } from "@/lib/seo";
import {
  SITE_DEFAULT_TITLE,
  SITE_DESCRIPTION,
  SITE_NAME,
} from "@/lib/site-config";

export const metadata: Metadata = {
  title: { absolute: SITE_DEFAULT_TITLE },
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
  openGraph: {
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    siteName: SITE_NAME,
    type: "website",
    locale: "en_AE",
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_DEFAULT_TITLE,
    description: SITE_DESCRIPTION,
  },
};

const facts = [
  "Total landed cost: item price plus shipping",
  "Sorted by lowest delivered price, always",
  "Warranty and seller type shown on every offer",
];

export default async function Home() {
  const snapshot =
    getProductView("iphone-16-128gb") ?? trendingProducts[0];
  const snapshotRange = priceRange(snapshot);
  const snapshotSave = Math.max(0, snapshotRange.max - snapshotRange.min);
  const snapshotOffers = [...snapshot.offers]
    .filter((offer) => offer.inStock)
    .sort((a, b) => totalCost(a) - totalCost(b))
    .slice(0, 3);

  let recentLive = await getRecentlyComparedLiveProducts(6);
  if (recentLive.length === 0) recentLive = [];

  const sampleGrid = (() => {
    const seen = new Set<string>();
    const picks = [] as typeof productViews;
    const add = (product: (typeof productViews)[number]) => {
      if (picks.length >= 6 || seen.has(product.slug)) return;
      seen.add(product.slug);
      picks.push(product);
    };
    // Prefer products with a real, verified photo so the fallback grid reads as
    // a retail catalogue, not a set of empty icon boxes.
    for (const product of [...trendingProducts, ...productViews]) {
      if (product.imageUrl) add(product);
    }
    for (const product of productViews) add(product);
    return picks;
  })();
  const recentProducts = recentLive.length > 0 ? recentLive : sampleGrid;

  return (
    <>
      <JsonLd data={homepageSchema()} />

      <section className="border-b border-line bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            UAE · AED · Multi-category price comparison
          </p>

          <div className="mt-3 grid gap-8 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] lg:items-start lg:gap-10">
            <div className="min-w-0">
              <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-navy sm:text-4xl">
                Compare prices across UAE stores
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-600">
                Search any product, brand or model, or paste a link from any store.
                We compare total landed cost — item price plus shipping — and sort
                by the cheapest delivered offer.
              </p>

              <div className="mt-6 w-full min-w-0 max-w-2xl">
                <SearchBar size="lg" />
              </div>
              <p className="mt-2 text-xs text-slate-500">
                Prices in AED · Shipping included in every total · No account needed
              </p>

              <div className="mt-5 flex flex-wrap gap-1.5">
                {categories.map((category) => (
                  <Link
                    key={category.name}
                    href={`/search?q=${encodeURIComponent(category.query)}`}
                    className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-navy transition-colors hover:border-slate-300 hover:bg-mist"
                  >
                    <ProductGlyph
                      icon={category.icon}
                      className="size-5 rounded-sm"
                      iconClassName="size-3 text-navy/60"
                    />
                    {category.name}
                  </Link>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-line bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                  Example comparison
                </p>
                <span className="rounded-sm border border-line bg-mist px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                  Sample data
                </span>
              </div>

              <div className="mt-3 flex items-center gap-3">
                <ProductVisual
                  icon={snapshot.icon}
                  imageUrl={snapshot.imageUrl}
                  alt={snapshot.name}
                  className="size-16 shrink-0"
                  imageClassName="p-1.5"
                />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-500">{snapshot.category}</p>
                  <h2 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-navy">
                    {snapshot.name}
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {snapshot.offers.length} stores compared
                  </p>
                </div>
              </div>

              <div className="mt-3 flex items-end justify-between gap-3 border-y border-line py-3">
                <div>
                  <p className="text-[11px] text-slate-500">Lowest delivered total</p>
                  <p className="mt-0.5 text-2xl font-semibold tracking-tight text-navy tabular-nums">
                    {formatAED(snapshotRange.min)}
                  </p>
                </div>
                {snapshotSave > 0 ? (
                  <p className="text-xs font-medium text-emerald-700 tabular-nums">
                    Save {formatAED(snapshotSave)} vs highest
                  </p>
                ) : null}
              </div>

              <ul className="mt-1 divide-y divide-line">
                {snapshotOffers.map((offer) => (
                  <li key={offer.id} className="flex items-center justify-between gap-3 py-2">
                    <StoreWordmark
                      store={offer.store}
                      className="border-0 bg-transparent px-0 py-0 shadow-none"
                    />
                    <span className="text-xs font-semibold text-navy tabular-nums">
                      {formatAED(totalCost(offer))}
                    </span>
                  </li>
                ))}
              </ul>

              <Link
                href={`/product/${snapshot.slug}`}
                className="mt-3 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md bg-electric-dark px-3 text-sm font-semibold text-white transition-colors hover:bg-navy"
              >
                Open comparison <ArrowRight className="size-4" />
              </Link>
              <p className="mt-2 text-right text-[11px] text-slate-500 tabular-nums">
                From {formatAED(lowestTotal(snapshot))} · incl. shipping
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-mist">
        <div className="mx-auto grid w-full max-w-6xl gap-2 px-4 py-4 sm:grid-cols-3 sm:gap-6 sm:px-6">
          {facts.map((fact) => (
            <p key={fact} className="flex items-start gap-2 text-xs text-slate-600">
              <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-700" />
              <span>{fact}</span>
            </p>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-semibold tracking-tight text-navy sm:text-2xl">
                Recently compared
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                {recentLive.length > 0
                  ? "Live products compared across UAE stores, newest first."
                  : "A sample of products with UAE store comparisons."}
              </p>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-3 py-2 text-sm font-medium text-navy transition-colors hover:border-slate-300 hover:bg-mist"
            >
              Browse all products <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>

          <p className="mt-6 border-t border-line pt-4 text-xs text-slate-500">
            {recentLive.length > 0
              ? "Live prices are cached and refreshed automatically. Every total includes shipping."
              : "Sample catalogue shown until live prices are compared for a product. Every total includes shipping."}
          </p>
        </div>
      </section>
    </>
  );
}
