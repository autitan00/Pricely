export type Category =
  | "Beauty & Perfumes"
  | "Fashion & Shoes"
  | "Phones & Tech"
  | "Laptops & PC Parts"
  | "Home & Kitchen"
  | "Watches & Jewelry"
  | "Baby & Toys"
  | "Sports & Outdoor"
  | "Books"
  | "Health & Grocery";

export type Condition = "New" | "Refurbished";

export type StoreType =
  | "Marketplace"
  | "Authorized Retailer"
  | "Independent Store";

export type WarrantyType =
  | "UAE Official Warranty"
  | "Seller Warranty"
  | "International"
  | "Check Retailer";

export type ProductIcon =
  | "smartphone"
  | "laptop"
  | "headphones"
  | "watch"
  | "beauty"
  | "fashion"
  | "home"
  | "baby"
  | "sports"
  | "book"
  | "grocery";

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
  | "dubaitech"
  | (string & {});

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
  /** Optional retailer logo for live retailers (Google Shopping thumbnail). */
  logoUrl?: string;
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
  /**
   * One-click Trustpilot search for the retailer. Live offers always carry a
   * dynamic search URL built from the retailer name returned by the price feed.
   */
  trustpilotSearchUrl?: string;
  /** True for retailers discovered live and not yet scored by Pricely. */
  isLive?: boolean;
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
  /** Product image from the live price feed (when available). */
  imageUrl?: string;
  /** Up to six validated real photos for the detail-page gallery (best first). */
  images?: string[];
  /** True when the product was created from live UAE shopping results. */
  isLive?: boolean;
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
  /**
   * True when `affiliateUrl` is a retailer search/results page rather than a
   * direct product listing (sample data or a substituted safe search link).
   */
  isSearchLink?: boolean;
  /** True when the offer came from a live UAE price fetch. */
  isLive?: boolean;
  /**
   * `direct_product` only when `affiliateUrl` is the exact retailer product
   * page. Search/results URLs and sample demo links are `search_fallback`.
   */
  linkType?: OfferLinkType;
  /** Total landed price returned by the feed, when it differs from base+shipping. */
  totalPriceAed?: number;
}

/** How an offer's outbound URL should be classified. */
export type OfferLinkType = "direct_product" | "search_fallback";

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

export type PriceSource = "cache" | "live" | "fallback";

/** One recorded lowest-price snapshot from the `price_history` table. */
export interface PriceHistorySnapshot {
  recordedAt: string;
  lowestTotalAed: number;
  lowestRetailer: string;
  offerCount: number;
}

/** Real change between the two latest recorded snapshots. */
export interface PriceChangeSummary {
  previousLowestAed: number;
  currentLowestAed: number;
  deltaAed: number;
  direction: "dropped" | "rose";
  previousRecordedAt: string;
  currentRecordedAt: string;
  retailer: string;
}

/** Response shape of `GET /api/compare?q=...`. */
export interface CompareResponse {
  source: PriceSource;
  isFallback: boolean;
  query: string;
  queryNormalized: string;
  product: Product | null;
  offers: OfferWithStore[];
  /** ISO timestamp of the live fetch / cache write, null for sample fallback. */
  fetchedAt: string | null;
  /** Human-readable reason when the live engine fell back to sample data. */
  message?: string;
  /** Real recorded lowest-price snapshots (oldest first). Empty for demo data. */
  history?: PriceHistorySnapshot[];
  /** Change between the two latest recorded snapshots, when one exists. */
  priceChange?: PriceChangeSummary | null;
  /** Total number of live store offers returned across all fetched pages. */
  totalStores?: number;
  /** True when SerpApi reported more store pages than we fetched. */
  hasMoreStores?: boolean;
}

/** Metadata passed to the comparison UI to describe price freshness. */
export interface ComparisonMeta {
  source: PriceSource;
  isFallback: boolean;
  fetchedAt?: string | null;
  query?: string;
  /** True while a live refresh is in flight on top of already-rendered data. */
  refreshing?: boolean;
}
