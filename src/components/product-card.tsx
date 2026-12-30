import Link from "next/link";

import { ProductVisual } from "@/components/product-visual";
import { WishlistButton } from "@/components/wishlist-button";
import { Button } from "@/components/ui/button";
import { WarrantyBadge } from "@/components/offer-badges";
import { formatAED, lowestOffer, lowestTotal, priceRange } from "@/lib/mock-data";
import type { ProductWithOffers } from "@/types/pricely";

function updatedLabel(iso: string | undefined): string | null {
  if (!iso) return null;
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return null;
  const minutes = Math.round((Date.now() - then) / 60_000);
  if (minutes < 1) return "Updated just now";
  if (minutes < 60) return `Updated ${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `Updated ${hours}h ago`;
  return null;
}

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
  const updated = product.isLive ? updatedLabel(best.lastVerifiedAt) : null;
  const meta = [
    `${product.offers.length} ${product.offers.length === 1 ? "store" : "stores"}`,
    best.condition,
    updated ?? (product.isLive ? "Live prices" : "Sample catalogue"),
  ];

  return (
    <article className="group flex flex-col rounded-lg border border-line bg-white p-4 transition-colors hover:border-slate-300">
      <Link
        href={href}
        aria-label={`Compare prices for ${product.name}`}
        className="block"
      >
        <ProductVisual
          icon={product.icon}
          imageUrl={product.imageUrl}
          alt={product.name}
          fallbackText={product.name}
          className="aspect-square w-full"
          imageClassName="p-4 sm:p-6"
          iconClassName="size-12"
        />
      </Link>

      <div className="mt-4 flex flex-1 flex-col">
        <div className="flex items-center justify-between gap-2">
          <p className="min-w-0 truncate text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {product.brand} · {product.category}
          </p>
          <WishlistButton
            slug={product.slug}
            name={product.name}
            variant="icon"
            className="shrink-0"
          />
        </div>
        <Link href={href}>
          <h3 className="mt-1.5 line-clamp-2 text-[15px] font-semibold leading-snug text-navy transition-colors group-hover:text-electric-dark">
            {product.name}
          </h3>
        </Link>

        <div className="mt-auto pt-4">
          <p className="text-[11px] font-medium text-slate-500">Lowest total (AED)</p>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <p className="text-2xl font-semibold tracking-tight text-navy tabular-nums">
              {formatAED(total)}
            </p>
            {spread >= 50 ? (
              <span className="text-[11px] font-medium text-emerald-700 tabular-nums">
                Save {formatAED(spread)}
              </span>
            ) : null}
          </div>
          <p className="mt-1.5 truncate text-xs text-slate-500">{meta.join(" · ")}</p>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <WarrantyBadge warranty={best.warrantyType} compact />
            <span className="truncate text-[11px] text-slate-500">
              Best at {best.shopTrust.sellerName}
            </span>
          </div>

          <Button
            asChild
            className="mt-3.5 w-full rounded-md bg-electric-dark text-sm font-semibold text-white hover:bg-navy"
          >
            <Link href={href}>Compare Prices</Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
