import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ListOrdered,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
  TrendingDown,
  Truck,
} from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { StoreWordmark } from "@/components/store-logo";
import { ProductGlyph, ProductVisual } from "@/components/product-visual";
import { SearchBar } from "@/components/search-bar";
import { JsonLd } from "@/components/seo/json-ld";
import {
  categories,
  formatAED,
  getProductView,
  mockOffers,
  mockStores,
  priceRange,
  productViews,
  totalCost,
  trendingProducts,
} from "@/lib/mock-data";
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

const steps = [
  {
    title: "Search the exact model",
    body: "We match your search to a specific model — not a vague category — so every offer is truly comparable.",
  },
  {
    title: "Compare landed cost",
    body: "Base price and shipping are added together, so the cheapest offer is the cheapest delivered to your door.",
  },
  {
    title: "Check the seller",
    body: "ShopTrust scores blend business reputation, product authenticity, delivery reliability and returns support.",
  },
];

const brandsCompared = [
  "Apple",
  "Samsung",
  "Sony",
  "Lenovo",
  "Dell",
  "ASUS",
  "Nintendo",
];

export default function Home() {
  const snapshot = getProductView("iphone-16-128gb") ?? trendingProducts[0];
  const snapshotRange = priceRange(snapshot);
  const snapshotSave = Math.max(0, snapshotRange.max - snapshotRange.min);
  const snapshotOffers = [...snapshot.offers]
    .filter((offer) => offer.inStock)
    .sort((a, b) => totalCost(a) - totalCost(b))
    .slice(0, 3);

  return (
    <>
      <JsonLd data={homepageSchema()} />
      <section className="relative overflow-hidden bg-navy">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_55%_55%_at_20%_0%,rgba(37,99,235,0.42),transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.16] [background-image:linear-gradient(to_right,rgba(255,255,255,0.14)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.14)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]"
        />
        <div className="relative mx-auto grid w-full max-w-6xl items-center gap-10 px-4 pb-14 pt-12 sm:px-6 sm:pb-16 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:pb-20 lg:pt-20">
          <div className="text-center lg:text-left">
            <div className="inline-flex flex-wrap items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-medium text-slate-200 backdrop-blur lg:justify-start">
              <span className="relative flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex size-1.5 rounded-full bg-blue-400" />
              </span>
              <MapPin className="size-3.5 text-blue-300" />
              UAE launch · Electronics &amp; Tech
              <span className="text-slate-500">|</span>
              <span className="text-slate-400">Sample catalogue</span>
            </div>

            <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
              Find better prices.
              <br />
              <span className="text-blue-400">Shop with confidence.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-relaxed text-slate-300 sm:text-base lg:mx-0">
              Compare total landed prices from UAE marketplaces, authorised retailers and
              independent shops — shipping included, warranty and seller trust clearly
              labelled.
            </p>

            <div className="mx-auto mt-8 w-full max-w-2xl lg:mx-0">
              <SearchBar size="lg" />
            </div>
            <p className="mt-3 text-xs text-slate-400">
              Prices in AED · Shipping included in every total · No account needed
            </p>

            <div className="mt-7 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
              {categories.map((category) => (
                <Link
                  key={category.name}
                  href={`/search?category=${encodeURIComponent(category.name)}`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-medium text-slate-100 backdrop-blur transition-colors hover:border-blue-400/40 hover:bg-white/10 sm:text-sm"
                >
                  <ProductGlyph
                    icon={category.icon}
                    className="size-6 rounded-md bg-white/10 ring-white/10"
                    iconClassName="size-3.5 text-blue-200"
                  />
                  {category.name}
                </Link>
              ))}
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="rounded-3xl border border-white/15 bg-white p-5 shadow-[0_30px_80px_-30px_rgba(2,6,23,0.85)] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
                  <Sparkles className="size-3.5" />
                  Live price snapshot
                </p>
                <span className="inline-flex items-center gap-1 rounded-full border border-line bg-mist px-2 py-0.5 text-[10px] font-medium text-slate-500">
                  <span className="size-1.5 rounded-full bg-emerald-500" />
                  Demo data
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3.5">
                <ProductVisual
                  icon={snapshot.icon}
                  imageUrl={snapshot.imageUrl}
                  className="size-20 shrink-0 sm:size-24"
                  imageClassName="p-2.5"
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
                    {snapshot.category}
                  </p>
                  <h2 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-navy sm:text-base">
                    {snapshot.name}
                  </h2>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <Star className="size-3.5 fill-amber-400 text-amber-400" />
                    {snapshot.rating.toFixed(1)}
                    <span className="text-slate-400">
                      · {snapshot.reviewCount.toLocaleString("en-US")} reviews
                    </span>
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-end justify-between gap-3 rounded-2xl bg-mist/70 px-4 py-3">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wide text-slate-500">
                    Lowest delivered total
                  </p>
                  <p className="mt-0.5 text-2xl font-semibold tracking-tight text-navy tabular-nums">
                    {formatAED(snapshotRange.min)}
                  </p>
                </div>
                {snapshotSave > 0 ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <TrendingDown className="size-3.5" />
                    Save {formatAED(snapshotSave)}
                  </span>
                ) : null}
              </div>

              <ul className="mt-3 space-y-1.5">
                {snapshotOffers.map((offer) => (
                  <li
                    key={offer.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-line/70 bg-white px-2.5 py-1.5"
                  >
                    <StoreWordmark store={offer.store} className="border-0 bg-transparent px-0 py-0 shadow-none" />
                    <span className="text-xs font-semibold text-navy tabular-nums">
                      {formatAED(totalCost(offer))}
                    </span>
                  </li>
                ))}
              </ul>

              <Link
                href={`/product/${snapshot.slug}`}
                className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-navy px-4 text-sm font-semibold text-white transition-colors hover:bg-navy-soft"
              >
                See full comparison <ArrowRight className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-4 py-6 sm:flex-row sm:items-center sm:gap-6 sm:px-6">
          <p className="shrink-0 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
            Brands compared
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 sm:gap-x-8">
            {brandsCompared.map((brand) => (
              <span
                key={brand}
                className="text-base font-semibold tracking-tight text-navy/80 sm:text-lg"
              >
                {brand}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="border-b border-line bg-white">
        <div className="mx-auto grid w-full max-w-6xl gap-6 px-4 py-8 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
          {[
            {
              icon: Truck,
              title: "Landed-cost pricing",
              body: "Base price plus shipping, always shown together.",
            },
            {
              icon: ShieldCheck,
              title: "ShopTrust seller scores",
              body: "Reputation and authenticity signals in one place.",
            },
            {
              icon: ShieldCheck,
              title: "Warranty clarity",
              body: "UAE Official vs Seller Warranty on every offer.",
            },
            {
              icon: ListOrdered,
              title: "Ranked by price, always",
              body: "No paid placements. Lowest total lands on top.",
            },
          ].map((item) => (
            <div key={item.title} className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-electric-soft text-electric">
                <item.icon className="size-[18px]" />
              </span>
              <div>
                <p className="text-sm font-semibold text-navy">{item.title}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{item.body}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
                Shop by category
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                Start with what you need
              </h2>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium text-navy transition-colors hover:border-slate-300 hover:text-electric"
            >
              Browse all products <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <Link
                key={category.name}
                href={`/search?category=${encodeURIComponent(category.name)}`}
                className="group overflow-hidden rounded-2xl border border-line bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-26px_rgba(15,23,42,0.35)]"
              >
                <div className="aspect-[16/10] overflow-hidden bg-mist">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={category.image}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 p-4">
                  <div>
                    <h3 className="text-sm font-semibold text-navy">{category.name}</h3>
                    <p className="mt-0.5 text-xs text-slate-500">{category.blurb}</p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-slate-300 transition-colors group-hover:text-electric" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-mist/70">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric">
                <MapPin className="size-3.5" />
                United Arab Emirates · AED
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
                Trending UAE Comparisons
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                The electronics UAE shoppers are comparing right now.
              </p>
            </div>
            <Link
              href="/search"
              className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-3.5 py-2 text-sm font-medium text-navy transition-colors hover:border-slate-300 hover:text-electric"
            >
              View all comparisons <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {trendingProducts.map((product) => (
              <ProductCard key={product.slug} product={product} />
            ))}
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-2 rounded-xl border border-line bg-white px-4 py-3 text-xs text-slate-500 sm:flex-row sm:items-center">
            <span className="inline-flex items-center gap-1.5">
              <BadgeCheck className="size-3.5 text-electric" />
              {productViews.length} products · {mockStores.length} UAE retailers · {mockOffers.length} sample offers
            </span>
            <span>Sample demo catalog — live UAE price sync not connected yet</span>
          </div>
        </div>
      </section>

      <section className="bg-white">
        <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
              How Pricely works
            </p>
            <h2 className="mt-2 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
              Price confidence, in three steps
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">
              We do the comparing so you can buy the right model, at the right total, from
              the right seller.
            </p>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {steps.map((step, index) => (
              <div
                key={step.title}
                className="relative rounded-2xl border border-line bg-white p-6"
              >
                <span className="grid size-9 place-items-center rounded-full bg-navy text-sm font-semibold text-white">
                  {index + 1}
                </span>
                <h3 className="mt-4 text-base font-semibold text-navy">{step.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-500">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="border-t border-line bg-electric-soft">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-start justify-between gap-5 px-4 py-10 sm:flex-row sm:items-center sm:px-6">
          <div>
            <h2 className="text-xl font-semibold tracking-tight text-navy sm:text-2xl">
              Know the price. Verify the seller.
            </h2>
            <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-slate-600">
              Every offer shows its total landed cost and a ShopTrust reputation score — so
              a cheap deal never has to be a blind one.
            </p>
          </div>
          <Link
            href="/search"
            className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg bg-navy px-5 text-sm font-semibold text-white transition-colors hover:bg-navy-soft"
          >
            Start comparing <ArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </>
  );
}
