import Link from "next/link";
import { Star } from "lucide-react";

import { ProductVisual } from "@/components/product-visual";
import { WishlistButton } from "@/components/wishlist-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { WarrantyBadge } from "@/components/offer-badges";
import { formatAED, lowestOffer, lowestTotal, priceRange } from "@/lib/mock-data";
import type { ProductWithOffers } from "@/types/pricely";

export function ProductCard({
  product,
  query,
}: {
  product: ProductWithOffers;
  query?: string;
}) {
  const best = lowestOffer(product);
  const total = lowestTotal(product);
  const range = priceRange(product);
  const spread = range.max - range.min;
  const href = query?.trim()
    ? `/product/${product.slug}?q=${encodeURIComponent(query.trim())}`
    : `/product/${product.slug}`;

  return (
    <article className="group flex flex-col rounded-2xl border border-line bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_18px_40px_-24px_rgba(15,23,42,0.35)]">
      <div className="relative">
        <Link
          href={href}
          aria-label={`Compare prices for ${product.name}`}
          className="block"
        >
          <ProductVisual
            icon={product.icon}
            imageUrl={product.imageUrl}
            label={product.isLive ? undefined : "Sample photo"}
            className="aspect-[4/3] w-full transition-transform duration-300 group-hover:scale-[1.01]"
          />
        </Link>
        {product.tag ? (
          <Badge className="absolute left-3 top-3 border-0 bg-white/95 text-[10px] font-semibold text-navy shadow-sm ring-1 ring-line">
            {product.tag}
          </Badge>
        ) : null}
        {!product.isLive && spread >= 50 ? (
          <span className="absolute bottom-3 left-3 rounded-full border border-emerald-200 bg-emerald-50/95 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 shadow-sm">
            Save {formatAED(spread)}
          </span>
        ) : null}
        <WishlistButton
          slug={product.slug}
          name={product.name}
          variant="icon"
          className="absolute right-3 top-3"
        />
      </div>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-electric">
            {product.category}
          </p>
          {product.isLive ? (
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
              Live UAE prices
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs font-medium text-slate-600">
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              {product.rating.toFixed(1)}
            </span>
          )}
        </div>
        <Link href={href}>
          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-navy transition-colors group-hover:text-electric">
            {product.name}
          </h3>
        </Link>
        <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">
          {product.isLive
            ? `${product.brand} · ${product.offers.length} live UAE offers`
            : product.specs.slice(0, 3).join(" · ")}
        </p>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
                Lowest total
              </p>
              <p className="mt-0.5 text-xl font-semibold tracking-tight text-navy tabular-nums">
                {formatAED(total)}
              </p>
            </div>
            <div className="text-right text-xs text-slate-500">
              <p className="font-medium text-navy">{product.offers.length} stores</p>
              <p>incl. shipping</p>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <WarrantyBadge warranty={best.warrantyType} compact />
            <span className="text-[11px] text-slate-400">
              Best at {best.shopTrust.sellerName}
            </span>
          </div>

          <Button
            asChild
            className="mt-3.5 w-full rounded-lg bg-electric text-sm font-semibold text-white hover:bg-electric-dark"
          >
            <Link href={href}>Compare Prices</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
