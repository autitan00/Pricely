"use client";

import {
  BadgeCheck,
  Building2,
  CalendarClock,
  ExternalLink,
  Flag,
  Globe2,
  Info,
  MapPin,
  ShieldCheck,
  Star,
} from "lucide-react";

import { StoreLogo } from "@/components/store-logo";
import { StoreTypeBadge, WarrantyBadge } from "@/components/offer-badges";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { OfferWithStore } from "@/lib/mock-data";
import { resolveOfferDestination, resolveStoreWebsite } from "@/lib/offer-links";
import { cn } from "@/lib/utils";

function scoreTone(score: number) {
  if (score >= 90)
    return { label: "Excellent", color: "#059669", soft: "bg-emerald-50 text-emerald-700" };
  if (score >= 80)
    return { label: "Very good", color: "#2563eb", soft: "bg-blue-50 text-blue-700" };
  if (score >= 70)
    return { label: "Good", color: "#d97706", soft: "bg-amber-50 text-amber-700" };
  return { label: "Fair", color: "#dc2626", soft: "bg-red-50 text-red-700" };
}

type BreakdownKey = "reputation" | "authenticity" | "delivery" | "returns";

const breakdownLabels: {
  key: BreakdownKey;
  label: string;
  hint: string;
}[] = [
  { key: "reputation", label: "Business reputation", hint: "Trading history and dispute record" },
  { key: "authenticity", label: "Product authenticity", hint: "Authorised stock and serial checks" },
  { key: "delivery", label: "Delivery reliability", hint: "On-time fulfilment and packaging" },
  { key: "returns", label: "Returns & support", hint: "Refund speed and support quality" },
];

export function TrustSheet({
  offer,
  productName,
  open,
  onOpenChange,
}: {
  offer: OfferWithStore | null;
  productName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  if (!offer) return null;

  const { store, shopTrust: seller } = offer;
  const destination = resolveOfferDestination(offer, productName);
  const storeWebsite = resolveStoreWebsite(store);
  const tone = scoreTone(seller.score);
  const trustpilotUrl = seller.trustpilotSearchUrl || seller.trustpilotProfileUrl;
  const trustpilotIsSearch = Boolean(seller.trustpilotSearchUrl);
  const unrated = !seller.verified || Boolean(seller.isLive);

  const facts = [
    {
      Icon: MapPin,
      label: "UAE physical address",
      value: seller.hasUaePhysicalAddress ? "Verified" : "Not on record",
      ok: seller.hasUaePhysicalAddress,
    },
    {
      Icon: CalendarClock,
      label: "Domain age",
      value: `${seller.domainAgeYears} yr${seller.domainAgeYears === 1 ? "" : "s"}`,
      ok: seller.domainAgeYears >= 5,
    },
    {
      Icon: Flag,
      label: "User reports",
      value: `${seller.userReportCount} report${seller.userReportCount === 1 ? "" : "s"}`,
      ok: seller.userReportCount < 20,
    },
    {
      Icon: Building2,
      label: "Seller since",
      value: String(seller.sinceYear),
      ok: true,
    },
  ];

  if (unrated) {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
          <SheetHeader className="border-b border-line px-6 pb-5 pt-6 text-left">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
              <ShieldCheck className="size-4" />
              ShopTrust verification
            </div>
            <SheetTitle className="mt-1 text-xl tracking-tight text-navy">
              Verify this live retailer
            </SheetTitle>
            <SheetDescription className="text-sm leading-relaxed text-slate-500">
              This store was found in live UAE Google Shopping results. Pricely has not yet
              scored its business reputation — use Trustpilot to check it before you buy.
            </SheetDescription>
          </SheetHeader>

          <div className="space-y-6 px-6 py-6">
            <div className="rounded-md border border-line bg-white p-4">
              <div className="flex items-center gap-3">
                <StoreLogo store={store} className="size-12" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy">{store.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    Seller: {seller.sellerName}
                  </p>
                  <p className="truncate text-[11px] text-slate-400">{seller.fulfilment}</p>
                </div>
                <span className="shrink-0 rounded-full border border-blue-100 bg-mist px-2 py-0.5 text-[10px] font-semibold text-electric-dark">
                  Live listing
                </span>
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                <StoreTypeBadge storeType={offer.storeType} />
                <WarrantyBadge warranty={offer.warrantyType} />
              </div>

              <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
                <Info className="mt-0.5 size-3.5 shrink-0" />
                <span>
                  <span className="font-semibold">Not yet scored by Pricely.</span> This
                  retailer is discovered dynamically from live price results, so we do not
                  have verified ShopTrust data (UAE address, domain age or user reports)
                  for it yet.
                </span>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-navy">
                How to verify this retailer
              </h3>
              <ol className="mt-2.5 space-y-2 text-xs leading-relaxed text-slate-600">
                <li className="flex gap-2 rounded-lg border border-line bg-white p-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-mist text-[10px] font-semibold text-electric-dark">
                    1
                  </span>
                  <span>
                    Open the Trustpilot search for{" "}
                    <span className="font-semibold text-navy">{store.name}</span> and check
                    recent reviews and how the seller replies.
                  </span>
                </li>
                <li className="flex gap-2 rounded-lg border border-line bg-white p-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-mist text-[10px] font-semibold text-electric-dark">
                    2
                  </span>
                  <span>
                    Confirm the retailer lists a UAE address, phone number and returns
                    policy on its own website before paying.
                  </span>
                </li>
                <li className="flex gap-2 rounded-lg border border-line bg-white p-3">
                  <span className="grid size-5 shrink-0 place-items-center rounded-full bg-mist text-[10px] font-semibold text-electric-dark">
                    3
                  </span>
                  <span>
                    Check the warranty wording on the retailer&apos;s page — Pricely labels
                    live offers as <span className="font-semibold text-navy">Check Retailer</span>{" "}
                    until it is verified.
                  </span>
                </li>
              </ol>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-mist p-3 text-[11px] leading-relaxed text-navy-muted">
              <Globe2 className="mt-0.5 size-3.5 shrink-0 text-electric-dark" />
              <span>
                <span className="font-semibold text-navy">Trustpilot search link:</span>{" "}
                <span className="break-all">{trustpilotUrl}</span>
              </span>
            </div>
          </div>

          <div className="mt-auto space-y-2 border-t border-line bg-mist/50 px-6 py-4">
            <Button asChild className="w-full gap-2 bg-electric-dark text-white hover:bg-electric-dark">
              <a href={trustpilotUrl} target="_blank" rel="noopener noreferrer">
                Verify {store.name} on Trustpilot <ExternalLink className="size-4" />
              </a>
            </Button>
            <Button
              asChild
              variant="outline"
              className="w-full gap-2 border-line bg-white text-navy hover:bg-mist"
            >
              <a
                href={destination.href}
                target="_blank"
                rel="nofollow sponsored noopener noreferrer"
              >
                {destination.label} <ExternalLink className="size-4" />
              </a>
            </Button>
            <p className="pt-1 text-center text-[10px] text-slate-400">
              Trustpilot opens a search for “{seller.sellerName}” · retailer link opens in a
              new tab
            </p>
          </div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-md">
        <SheetHeader className="border-b border-line px-6 pb-5 pt-6 text-left">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wide text-electric-dark">
            <ShieldCheck className="size-4" />
            ShopTrust verification
          </div>
          <SheetTitle className="mt-1 text-xl tracking-tight text-navy">
            Verify seller &amp; Trustpilot
          </SheetTitle>
          <SheetDescription className="text-sm leading-relaxed text-slate-500">
            Business reputation is separate from product authenticity. Here is what sits
            behind this seller&apos;s score.
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 px-6 py-6">
          <div className="rounded-md border border-line bg-white p-4">
            <div className="flex items-center gap-3">
              <StoreLogo store={store} className="size-12" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <p className="truncate text-sm font-semibold text-navy">{store.name}</p>
                  {seller.verified ? (
                    <BadgeCheck className="size-4 shrink-0 text-electric-dark" />
                  ) : null}
                </div>
                <p className="truncate text-xs text-slate-500">
                  Seller: {seller.sellerName} · since {seller.sinceYear}
                </p>
                <p className="truncate text-[11px] text-slate-400">{seller.fulfilment}</p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              <StoreTypeBadge storeType={offer.storeType} />
              <WarrantyBadge warranty={offer.warrantyType} />
            </div>

            <div className="mt-4 flex items-center gap-4 rounded-lg bg-mist/80 p-3">
              <div
                className="relative grid size-[70px] shrink-0 place-items-center rounded-full"
                style={{
                  background: `conic-gradient(${tone.color} ${seller.score}%, #e2e8f0 0)`,
                }}
              >
                <div className="grid size-[56px] place-items-center rounded-full bg-white">
                  <span className="text-lg font-semibold leading-none text-navy">
                    {seller.score}
                  </span>
                  <span className="text-[9px] uppercase tracking-wide text-slate-400">
                    / 100
                  </span>
                </div>
              </div>
              <div>
                <span
                  className={cn(
                    "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    tone.soft,
                  )}
                >
                  {tone.label}
                </span>
                <p className="mt-1.5 flex items-center gap-1 text-sm font-semibold text-navy">
                  <Star className="size-4 fill-amber-400 text-amber-400" />
                  {seller.trustpilotRating.toFixed(1)} / 5
                  <span className="font-normal text-slate-500">Trustpilot</span>
                </p>
                <p className="text-xs text-slate-500">
                  {seller.reviewCount.toLocaleString("en-US")} reviews · sample data
                </p>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-navy">Verification facts</h3>
            <dl className="mt-2.5 grid grid-cols-2 gap-2">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-lg border border-line bg-white p-3"
                >
                  <dt className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-wide text-slate-500">
                    <fact.Icon className="size-3.5" />
                    {fact.label}
                  </dt>
                  <dd
                    className={cn(
                      "mt-1 text-sm font-semibold",
                      fact.ok ? "text-navy" : "text-amber-600",
                    )}
                  >
                    {fact.value}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
              <Globe2 className="size-3" />
              {offer.vatIncluded ? "Prices include 5% UAE VAT." : "Price may exclude VAT."}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-navy">Score breakdown</h3>
            <div className="mt-3 space-y-3">
              {breakdownLabels.map((item) => {
                const value = seller.breakdown[item.key];
                return (
                  <div key={item.key}>
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-xs font-medium text-navy-muted">{item.label}</span>
                      <span className="text-xs font-semibold tabular-nums text-navy">
                        {value}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
                      <div
                        className="h-full rounded-full bg-electric-dark"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-400">{item.hint}</p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-line bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-navy">
                <BadgeCheck className="size-3.5 text-electric-dark" />
                Business reputation
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Whether the retailer is a legitimate, established business: trading history,
                company records, dispute rate and customer service record.
              </p>
            </div>
            <div className="rounded-lg border border-line bg-white p-3.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-navy">
                <ShieldCheck className="size-3.5 text-electric-dark" />
                Product authenticity
              </p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
                Whether the item is genuine, region-correct stock: authorised supply,
                serial-number checks and reported counterfeit listings.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 rounded-lg border border-blue-100 bg-mist p-3 text-[11px] leading-relaxed text-navy-muted">
            <Info className="mt-0.5 size-3.5 shrink-0 text-electric-dark" />
            <span>
              <span className="font-semibold text-navy">Prototype note:</span> this score is
              illustrative sample data. No Trustpilot or retailer API is queried, and no live
              verification is performed.
            </span>
          </div>
        </div>

        <div className="mt-auto space-y-2 border-t border-line bg-mist/50 px-6 py-4">
          <Button asChild className="w-full gap-2 bg-electric-dark text-white hover:bg-electric-dark">
            <a href={trustpilotUrl} target="_blank" rel="noopener noreferrer">
              {trustpilotIsSearch ? "Verify on Trustpilot" : "View Trustpilot profile"}{" "}
              <ExternalLink className="size-4" />
            </a>
          </Button>
          <Button
            asChild
            variant="outline"
            className="w-full gap-2 border-line bg-white text-navy hover:bg-mist"
          >
            <a
              href={storeWebsite.href}
              target="_blank"
              rel="nofollow sponsored noopener noreferrer"
            >
              {storeWebsite.label} <ExternalLink className="size-4" />
            </a>
          </Button>
          <p className="pt-1 text-center text-[10px] text-slate-400">
            External links open in a new tab · sample destinations
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
