"use client";

import Link from "next/link";
import { ArrowRight, Heart, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ProductCard } from "@/components/product-card";
import { TargetPriceAlert } from "@/components/target-price-alert";
import { useWishlist } from "@/components/wishlist-provider";
import { Button } from "@/components/ui/button";
import { getProductView, lowestTotal } from "@/lib/mock-data";
import type { ProductWithOffers } from "@/types/pricely";

export default function WishlistPage() {
  const { items, count, ready, clear } = useWishlist();

  const saved = items
    .map((slug) => getProductView(slug))
    .filter((product): product is ProductWithOffers => Boolean(product));

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
            <Heart className="size-3.5" />
            Saved comparisons
          </p>
          <h1 className="mt-1.5 text-2xl font-semibold tracking-tight text-navy sm:text-3xl">
            Your wishlist
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {ready
              ? count === 0
                ? "Save models to revisit their latest sample prices."
                : `${count} ${count === 1 ? "model" : "models"} saved on this device.`
              : "Loading your saved models…"}
          </p>
        </div>
        {ready && count > 0 ? (
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              clear();
              toast("Wishlist cleared");
            }}
            className="h-9 gap-1.5 px-3 text-xs font-medium text-slate-500 hover:bg-mist hover:text-red-600"
          >
            <Trash2 className="size-3.5" />
            Clear wishlist
          </Button>
        ) : null}
      </div>

      {!ready ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="h-[380px] animate-pulse rounded-lg border border-line bg-mist/60"
            />
          ))}
        </div>
      ) : saved.length > 0 ? (
        <div className="mt-8 grid items-start gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {saved.map((product) => (
            <div key={product.slug} className="flex min-w-0 flex-col gap-3">
              <ProductCard product={product} />
              <TargetPriceAlert
                slug={product.slug}
                name={product.name}
                currentPrice={lowestTotal(product)}
                variant="compact"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 rounded-lg border border-dashed border-line bg-white px-6 py-16 text-center">
          <span className="mx-auto grid size-14 place-items-center rounded-full bg-mist text-electric-dark">
            <Heart className="size-7" />
          </span>
          <h2 className="mt-4 text-lg font-semibold text-navy">
            Nothing saved yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            Tap the heart on any comparison to keep an eye on it. Your wishlist is stored
            locally in this browser — no account needed.
          </p>
          <Button
            asChild
            className="mt-5 gap-2 bg-electric-dark text-white hover:bg-electric-dark"
          >
            <Link href="/search">
              Browse comparisons <ArrowRight className="size-4" />
            </Link>
          </Button>
        </div>
      )}

      {ready && saved.length > 0 ? (
        <div className="mt-6 flex items-center gap-2 rounded-md border border-line bg-mist/50 px-4 py-3 text-[11px] text-slate-500">
          <Heart className="size-3.5 text-electric-dark" />
          Saved models and target price alerts are stored in this browser only. Sample
          prices are for demonstration; automatic email and push alerts will activate once
          user accounts are connected.
        </div>
      ) : null}
    </div>
  );
}
