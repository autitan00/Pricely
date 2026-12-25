"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Check,
  Copy,
  ExternalLink,
  Info,
  ShieldCheck,
} from "lucide-react";

import { StoreLogo } from "@/components/store-logo";
import { StoreTypeBadge, WarrantyBadge } from "@/components/offer-badges";
import { Button } from "@/components/ui/button";
import { resolveOfferDestination } from "@/lib/offer-links";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";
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
  const [copied, setCopied] = useState(false);

  if (!offer) return null;

  const store = offer.store;
  const total = totalCost(offer);
  const destination = resolveOfferDestination(offer, product.name);

  const handleCopy = async () => {
    const write = async () => {
      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(destination.href);
          return;
        } catch {
          // Clipboard permission can be blocked inside embedded previews.
        }
      }
      const area = document.createElement("textarea");
      area.value = destination.href;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    };
    try {
      await write();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] gap-0 overflow-y-auto overflow-x-hidden p-0 sm:max-w-md">
        <DialogHeader className="min-w-0 border-b border-line px-6 pb-4 pt-6 text-left">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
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

        <div className="min-w-0 space-y-4 px-6 py-5">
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

          <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-mist p-3 text-[11px] leading-relaxed text-navy-muted">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-electric-dark" />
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
                  up to {PRICE_CACHE_TTL_HOURS} hours. The retailer&apos;s price, stock and delivery fee may have
                  changed since — confirm the total on {store.name} before paying. No
                  affiliate tracking is active yet.
                </>
              ) : (
                <>
                  This is a sample offer. No live prices are shown here and no affiliate
                  tracking is active. Continuing opens a sample retailer search link in a
                  new tab.
                </>
              )}
            </span>
          </div>

          <div className="rounded-lg border border-line bg-white p-3">
            <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
              Destination
            </p>
            <p className="mt-1 select-all break-all text-[11px] text-slate-600">{destination.href}</p>
            <p className="mt-1 text-[10px] leading-relaxed text-slate-400">
              {destination.note}
            </p>
          </div>
        </div>

        <DialogFooter className="min-w-0 gap-3 border-t border-line bg-mist/50 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <Button
            variant="ghost"
            className="text-slate-600 hover:bg-white hover:text-navy"
            onClick={() => onOpenChange(false)}
          >
            Stay on Pricely
          </Button>
          {offer.inStock && destination.href ? (
            <div className="flex w-full min-w-0 flex-col gap-2 sm:w-auto sm:max-w-[15rem]">
              <Button
                type="button"
                variant="outline"
                onClick={handleCopy}
                className="w-full gap-2 border-line bg-white text-navy hover:bg-mist sm:w-auto"
              >
                {copied ? (
                  <Check className="size-3.5 text-emerald-600" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                {copied ? "Copied" : "Copy link"}
              </Button>
              <Button asChild className="w-full gap-2 whitespace-normal bg-electric-dark text-center text-white hover:bg-electric-dark sm:w-auto">
                <a
                  href={destination.href}
                  target="_blank"
                  rel="nofollow sponsored noopener noreferrer"
                >
                  {destination.label} <ExternalLink className="size-3.5" />
                </a>
              </Button>
            </div>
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
