import type { Metadata } from "next";

import { LiveSearchResults } from "@/components/live-search-results";
import { SearchBar } from "@/components/search-bar";
import { parseSearchInput } from "@/lib/product-url";
import { createMetadata } from "@/lib/seo";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";

export const metadata: Metadata = {
  ...createMetadata({
    title: "Compare prices",
    description:
      `Search live UAE prices across all product categories from Google Shopping, cached for ${PRICE_CACHE_TTL_HOURS} hours and sorted by total landed cost with shipping included.`,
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
  const parsed = parseSearchInput(q);
  const query = parsed.kind === "url" ? parsed.query : q.trim();
  const needsModel = parsed.kind === "url" && Boolean(parsed.needsModel);

  const heading = query
    ? `Results for “${query}”`
    : needsModel
      ? "Enter a model name"
      : category
        ? `${category} comparisons`
        : "All comparisons";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <div className="rounded-lg border border-line bg-white p-4 sm:p-5">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
          UAE · AED · Price search
        </p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          {needsModel
            ? parsed.message ??
              "That link has no readable product name. Enter the model name instead."
            : query
              ? `Live UAE offers are fetched automatically and cached for ${PRICE_CACHE_TTL_HOURS} hours. Every total includes shipping.`
              : "Search any product, brand, model or pasted store link. Every total includes shipping."}
        </p>
        <div className="mt-4 w-full min-w-0 max-w-2xl">
          <SearchBar key={q} defaultValue={q} />
        </div>
        <p className="mt-2 text-xs text-slate-500">
          Search any product, brand or model — or paste a link from any UAE store, such as
          Sephora, Namshi, Amazon.ae, Noon, IKEA or iHerb.
        </p>
      </div>

      <LiveSearchResults query={query} category={category} />
    </div>
  );
}
