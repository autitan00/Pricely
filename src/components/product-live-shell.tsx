"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { SearchX } from "lucide-react";

import { ComparisonSkeleton } from "@/components/comparison/comparison-skeleton";
import { ProductComparison } from "@/components/comparison/product-comparison";
import { Button } from "@/components/ui/button";
import type {
  CompareResponse,
  ComparisonMeta,
  PriceChangeSummary,
  PriceHistorySnapshot,
  ProductWithOffers,
} from "@/types/pricely";

type Loaded = {
  product: ProductWithOffers;
  meta: ComparisonMeta;
  history?: PriceHistorySnapshot[];
  priceChange?: PriceChangeSummary | null;
};

/**
 * Product comparison wrapper that refreshes prices through /api/compare.
 *
 * - Sample product slugs render immediately, then upgrade to live/cached UAE
 *   offers when the engine returns them.
 * - Live-only slugs show a skeleton while the comparison is fetched.
 */
export function ProductLiveShell({
  slug,
  initialProduct,
  initialQuery,
}: {
  slug: string;
  initialProduct: ProductWithOffers | null;
  initialQuery?: string;
}) {
  const query = (
    initialQuery?.trim() ||
    initialProduct?.name ||
    slug.replace(/-/g, " ")
  ).trim();

  const [state, setState] = useState<Loaded | null>(
    initialProduct
      ? {
          product: initialProduct,
          meta: { source: "fallback", isFallback: true, fetchedAt: null, refreshing: true },
          history: [],
          priceChange: null,
        }
      : null,
  );
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const response = await fetch(`/api/compare?q=${encodeURIComponent(query)}`, {
          cache: "no-store",
        });
        const data = (await response.json()) as Partial<CompareResponse>;
        if (cancelled) return;

        if (data.product && Array.isArray(data.offers) && data.offers.length > 0) {
          const nextProduct: ProductWithOffers = {
            ...data.product,
            offers: data.offers,
          };

          if (data.isFallback) {
            // Keep the known sample product when we already have one.
            if (initialProduct) {
              setState({
                product: initialProduct,
                meta: {
                  source: "fallback",
                  isFallback: true,
                  fetchedAt: null,
                  refreshing: false,
                },
                history: [],
                priceChange: null,
              });
            } else {
              setState({
                product: nextProduct,
                meta: {
                  source: "fallback",
                  isFallback: true,
                  fetchedAt: data.fetchedAt ?? null,
                },
                history: [],
                priceChange: null,
              });
            }
          } else {
            setState({
              product: nextProduct,
              meta: {
                source: data.source === "cache" ? "cache" : "live",
                isFallback: false,
                fetchedAt: data.fetchedAt ?? null,
                query,
              },
              history: data.history ?? [],
              priceChange: data.priceChange ?? null,
            });
          }
        } else if (initialProduct) {
          setState({
            product: initialProduct,
            meta: { source: "fallback", isFallback: true, fetchedAt: null },
            history: [],
            priceChange: null,
          });
        } else {
          setFailed(true);
        }
      } catch {
        if (cancelled) return;
        if (initialProduct) {
          setState({
            product: initialProduct,
            meta: { source: "fallback", isFallback: true, fetchedAt: null },
            history: [],
            priceChange: null,
          });
        } else {
          setFailed(true);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [query, initialProduct]);

  if (!state && loading) {
    return <ComparisonSkeleton />;
  }

  if (!state) {
    return (
      <div className="mx-auto w-full max-w-2xl px-4 py-16 sm:px-6">
        <div className="rounded-lg border border-dashed border-line bg-white px-6 py-14 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-full bg-mist text-slate-400">
            <SearchX className="size-6" />
          </span>
          <h1 className="mt-4 text-lg font-semibold text-navy">
            We couldn&apos;t find live offers for “{query}”
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            {failed
              ? "The live UAE price feed didn't return any matches. Try a more specific model name or search again."
              : "No UAE retailers matched this model right now. Try a more specific model name."}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              asChild
              className="gap-2 rounded-lg bg-electric-dark text-white hover:bg-electric-dark"
            >
              <Link href={`/search?q=${encodeURIComponent(query)}`}>Search again</Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="gap-2 rounded-lg border-line bg-white text-navy hover:bg-mist"
            >
              <Link href="/">Back to home</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <ProductComparison
      product={state.product}
      meta={state.meta}
      history={state.history}
      priceChange={state.priceChange}
    />
  );
}
