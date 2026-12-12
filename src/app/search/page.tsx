import type { Metadata } from "next";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { ProductCard } from "@/components/product-card";
import { SearchBar } from "@/components/search-bar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { categories, searchProductViews } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Compare prices — Pricely",
  description:
    "Browse sample UAE electronics comparisons, sorted by total landed cost with shipping included.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q = "", category = "" } = await searchParams;
  const query = q.trim();

  const results = searchProductViews(query).filter(
    (product) => !category || product.category === category,
  );

  const heading = query
    ? `Results for “${query}”`
    : category
      ? `${category} comparisons`
      : "All comparisons";

  const buildHref = (nextCategory?: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextCategory) params.set("category", nextCategory);
    const suffix = params.toString();
    return suffix ? `/search?${suffix}` : "/search";
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="rounded-2xl border border-line bg-mist/60 p-5 sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
          UAE · AED · Sample catalogue
        </p>
        <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
          {heading}
        </h1>
        <p className="mt-1.5 text-sm text-slate-500">
          {results.length} {results.length === 1 ? "model" : "models"} found · every total
          includes shipping
        </p>
        <div className="mt-4 max-w-2xl">
          <SearchBar key={query} defaultValue={query} />
        </div>
      </div>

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
          className="ml-auto border-line bg-white text-[10px] font-medium text-slate-400"
        >
          Ranked by lowest total
        </Badge>
      </div>

      {results.length > 0 ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-white px-6 py-16 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400">
            <SearchX className="size-6" />
          </span>
          <h2 className="mt-4 text-base font-semibold text-navy">
            No matching models in the sample catalogue
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            This prototype includes a small set of UAE electronics. Try a different model,
            brand or category — or clear your filters.
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-5 border-line bg-white text-navy hover:bg-mist"
          >
            <Link href="/search">Clear search &amp; filters</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
