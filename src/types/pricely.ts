export type Category = "Smartphones" | "Laptops" | "Audio" | "Smartwatches";

export type Condition = "New" | "Refurbished";

export type StoreType =
  | "Marketplace"
  | "Authorized Retailer"
  | "Independent Store";

export type WarrantyType =
  | "UAE Official Warranty"
  | "Seller Warranty"
  | "International";

export type ProductIcon = "smartphone" | "laptop" | "headphones" | "watch";

export type StoreKey =
  | "amazon"
  | "noon"
  | "sharaf"
  | "jumbo"
  | "emax"
  | "carrefour"
  | "apple"
  | "ecity"
  | "alfalak"
  | "gulftech"
  | "dubaitech";

/**
 * `stores` table — one row per UAE retailer.
 * Maps directly to a Supabase `stores` table.
 */
export interface Store {
  id: StoreKey;
  name: string;
  short: string;
  color: string;
  text: string;
  website: string;
  /** Denormalised for filtering; authoritative value lives on the offer. */
  storeType: StoreType;
}

/**
 * `shop_trust_records` table — one row per store, keyed by `storeId`.
 * Maps directly to a Supabase `shop_trust_records` table.
 */
export interface ShopTrustRecord {
  id: string;
  storeId: StoreKey;
  sellerName: string;
  /** Composite ShopTrust score, 0–100. */
  score: number;
  reviewCount: number;
  trustpilotRating: number;
  trustpilotProfileUrl: string;
  hasUaePhysicalAddress: boolean;
  domainAgeYears: number;
  /** Number of user-submitted price / seller reports. */
  userReportCount: number;
  verified: boolean;
  sinceYear: number;
  fulfilment: string;
  breakdown: {
    reputation: number;
    authenticity: number;
    delivery: number;
    returns: number;
  };
}

/**
 * `products` table — one row per exact model.
 * Maps directly to a Supabase `products` table.
 */
export interface Product {
  id: string;
  slug: string;
  name: string;
  exactModelNumber: string;
  gtinBarcode: string;
  brand: string;
  category: Category;
  icon: ProductIcon;
  specs: string[];
  blurb: string;
  rating: number;
  reviewCount: number;
  trending: boolean;
  tag?: string;
}

/**
 * `offers` table — one row per product/store/condition combination.
 * Maps directly to a Supabase `offers` table.
 */
export interface Offer {
  id: string;
  productSlug: string;
  storeId: StoreKey;
  storeType: StoreType;
  condition: Condition;
  basePriceAed: number;
  shippingAed: number;
  vatIncluded: boolean;
  warrantyType: WarrantyType;
  inStock: boolean;
  stockNote?: string;
  /** ISO 8601 timestamp of the last successful price verification. */
  lastVerifiedAt: string;
  affiliateUrl: string;
}

/** Offer joined with its store + ShopTrust record, as returned by a query. */
export interface OfferWithStore extends Offer {
  store: Store;
  shopTrust: ShopTrustRecord;
}

/** Product joined with all of its offers, as returned by a query. */
export interface ProductWithOffers extends Product {
  offers: OfferWithStore[];
}

export type SortKey = "price" | "rating";

export type StoreScope = "all" | "authorized";

export type ConditionFilter = "all" | Condition;
