import {
  buildRetailerSearchUrl,
  isValidHttpUrl,
} from "@/lib/affiliates/wrapLink";
import type { OfferWithStore, Store } from "@/types/pricely";

export interface OfferDestination {
  href: string;
  /** Button text — never claims a direct listing when this is a search. */
  label: string;
  isSearch: boolean;
  note: string;
}

/**
 * Resolve the exact outbound destination for an offer.
 *
 * - Live offer with a valid direct product URL → the product URL.
 * - Sample offer or substituted link → a safe retailer search URL on the
 *   retailer's own domain, or a Google Shopping search when the retailer has no
 *   real domain. Never returns an empty, relative or placeholder URL.
 */
export function resolveOfferDestination(
  offer: OfferWithStore,
  productName: string,
): OfferDestination {
  const direct = offer.affiliateUrl?.trim() ?? "";

  if (!offer.isSearchLink && isValidHttpUrl(direct)) {
    return {
      href: direct,
      label: "Go to Product Page",
      isSearch: false,
      note: `Opens the exact product page on ${offer.store.name} in a new tab. Confirm the price and stock there before paying.`,
    };
  }

  const search = buildRetailerSearchUrl(
    offer.store.name,
    productName,
    offer.store.website,
  );

  const demo = offer.isLive ? "" : " (demo link)";

  if (search.via === "retailer") {
    return {
      href: search.href,
      label: `Search on ${offer.store.name}${demo}`,
      isSearch: true,
      note: `Sample/search link: opens a ${offer.store.name} search for this exact product in a new tab.`,
    };
  }

  return {
    href: search.href,
    label: `Search for ${offer.store.name} on Google${demo}`,
    isSearch: true,
    note: "This retailer has no direct listing, so this opens a safe Google Shopping search for the product.",
  };
}

/** Resolve the retailer's own site for the trust sheet's "verify" button. */
export function resolveStoreWebsite(store: Store): OfferDestination {
  if (isValidHttpUrl(store.website)) {
    return {
      href: store.website,
      label: `Verify on ${store.name}`,
      isSearch: false,
      note: `Opens ${store.name} in a new tab.`,
    };
  }

  const search = buildRetailerSearchUrl(store.name, "", store.website);
  return {
    href: search.href,
    label: `Search for ${store.name} on Google`,
    isSearch: true,
    note: "This sample store has no live website, so this opens a safe Google Shopping search.",
  };
}
