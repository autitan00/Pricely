import type { Metadata } from "next";

import { LiveSearchResults } from "@/components/live-search-results";
import { SearchBar } from "@/components/search-bar";
import { createMetadata } from "@/lib/seo";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";

export const metadata: Metadata = {
  ...createMetadata({
    title: "Compare prices",
    description:
      `Search live UAE electronics prices from Google Shopping, cached for ${PRICE_CACHE_TTL_HOURS} hours and sorted by total landed cost with shipping included.`,
    path: "/search",
  }),
  robots: { index: false, follow: true },
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q = "", category = "" } = await searchParams;
  const query = q.trim();

  const heading = query
    ? `Results for “${query}”`
    : category
      ? `${category} comparisons`
      : "All comparisons";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="rounded-2xl border border-line bg-mist/60 p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
          UAE · AED · Live price search
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          {query
            ? `Live UAE offers are fetched automatically and cached for ${PRICE_CACHE_TTL_HOURS} hours · every total includes shipping`
            : "Browse the sample catalogue or search any product to fetch live UAE prices · every total includes shipping"}
        </p>
        <div className="mt-4 max-w-2xl">
          <SearchBar key={query} defaultValue={query} />
        </div>
      </div>

      <LiveSearchResults query={query} category={category} />
    </div>
  );
}
