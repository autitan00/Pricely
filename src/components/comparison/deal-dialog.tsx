"use client";

import { AlertTriangle, ExternalLink, Info, ShieldCheck } from "lucide-react";

import { StoreLogo } from "@/components/store-logo";
import { StoreTypeBadge, WarrantyBadge } from "@/components/offer-badges";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  formatAED,
  offerVerificationLabel,
  shippingLabel,
  totalCost,
  type OfferWithStore,
  type ProductWithOffers,
} from "@/lib/mock-data";

export function DealDialog({
  offer,
  product,
  open,
  onOpenChange,
}: {
  offer: OfferWithStore | null;
  product: ProductWithOffers;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!offer) return null;

  const store = offer.store;
  const total = totalCost(offer);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <DialogHeader className="border-b border-line px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-electric">
            <ExternalLink className="size-3.5" />
            Redirect preview
          </div>
          <DialogTitle className="mt-1 text-xl tracking-tight text-navy">
            You&apos;re about to visit {store.name}
          </DialogTitle>
          <DialogDescription className="text-sm leading-relaxed text-slate-500">
            Here&apos;s the offer you selected before you leave Pricely.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 px-6 py-5">
          <div className="flex items-center gap-3">
            <StoreLogo store={store} className="size-11" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-navy">{store.name}</p>
              <p className="truncate text-xs text-slate-500">
                Sold by {offer.shopTrust.sellerName}
              </p>
            </div>
            <span
              className={
                offer.condition === "New"
                  ? "rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                  : "rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700"
              }
            >
              {offer.condition}
            </span>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <StoreTypeBadge storeType={offer.storeType} />
            <WarrantyBadge warranty={offer.warrantyType} />
          </div>

          <div className="rounded-lg border border-line bg-mist/60 p-4">
            <p className="text-xs font-medium text-slate-500">{product.name}</p>
            <dl className="mt-2 space-y-1 text-xs text-slate-600">
              <div className="flex justify-between">
                <dt>Base price</dt>
                <dd className="tabular-nums">{formatAED(offer.basePriceAed)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>Shipping</dt>
                <dd className="tabular-nums">{shippingLabel(offer.shippingAed)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>VAT</dt>
                <dd>{offer.vatIncluded ? "Included" : "Not included"}</dd>
              </div>
              <div className="mt-2 flex items-baseline justify-between border-t border-line pt-2">
                <dt className="text-xs font-semibold uppercase tracking-wide text-navy-muted">
                  Total landed cost
                </dt>
                <dd className="text-lg font-semibold tabular-nums text-navy">
                  {formatAED(total)}
                </dd>
              </div>
            </dl>
            <p className="mt-2 text-[10px] text-slate-400">
              {offerVerificationLabel(offer)}
            </p>
          </div>

          {offer.inStock ? null : (
            <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-[11px] leading-relaxed text-red-700">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
              <span>
                <span className="font-semibold">Out of stock at last check.</span>{" "}
                {offer.stockNote ?? "The retailer may restock this model later."}
              </span>
            </div>
          )}

          <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-electric-soft p-3 text-[11px] leading-relaxed text-navy-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-electric" />
            <span>
              <span className="font-semibold text-navy">Affiliate disclosure:</span> Pricely
              may earn a commission if you buy through this link, at no extra cost to you.
              Commissions never affect ranking — offers are ordered by total landed cost.
            </span>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-line bg-white p-3 text-[11px] leading-relaxed text-slate-500">
            <Info className="mt-0.5 size-3.5 shrink-0 text-slate-400" />
            <span>
              {offer.isLive ? (
                <>
                  This price was fetched live from Google Shopping (UAE) and is cached for
                  up to 6 hours. The retailer&apos;s price, stock and delivery fee may have
                  changed since — confirm the total on {store.name} before paying. No
                  affiliate tracking is active yet.
                </>
              ) : (
                <>
                  This is a sample offer. No live prices are shown here and no affiliate
                  tracking is active. Continuing opens a sample retailer URL in a new tab.
                </>
              )}
            </span>
          </div>
        </div>

        <DialogFooter className="border-t border-line bg-mist/50 px-6 py-4 sm:justify-between">
          <Button
            variant="ghost"
            className="text-slate-600 hover:bg-white hover:text-navy"
            onClick={() => onOpenChange(false)}
          >
            Stay on Pricely
          </Button>
          {offer.inStock ? (
            <Button asChild className="gap-2 bg-electric text-white hover:bg-electric-dark">
              <a
                href={offer.affiliateUrl}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
              >
                Continue to {store.name} <ExternalLink className="size-3.5" />
              </a>
            </Button>
          ) : (
            <Button disabled className="gap-2 bg-slate-300 text-white">
              Currently out of stock
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
