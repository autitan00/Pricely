import { buildRetailerSearchUrl } from "@/lib/affiliates/wrapLink";
import type {
  Category,
  Offer,
  OfferWithStore,
  Product,
  ProductIcon,
  ProductWithOffers,
  ShopTrustRecord,
  Store,
  StoreKey,
  StoreType,
  WarrantyType,
} from "@/types/pricely";

/**
 * ---------------------------------------------------------------------------
 * PRICELY SAMPLE DATA
 * ---------------------------------------------------------------------------
 * Every price, seller score and timestamp below is demonstration data.
 * The shape mirrors the intended Supabase schema so these arrays can be
 * replaced by query results without changing the UI:
 *
 *   stores              → mockStores
 *   products            → mockProducts
 *   offers              → mockOffers
 *   shop_trust_records  → mockShopTrustRecords
 *
 * Swap the exports at the bottom of this file for Supabase queries and the
 * rest of the app keeps working.
 * ---------------------------------------------------------------------------
 */

export type { OfferWithStore, ProductWithOffers };

export const SAMPLE_NOW = new Date("2026-12-12T13:40:00+04:00");

const minutesAgo = (minutes: number) =>
  new Date(SAMPLE_NOW.getTime() - minutes * 60_000).toISOString();

const affiliate = (store: Store, query: string) =>
  buildRetailerSearchUrl(store.name, query, store.website).href;

export const categories: {
  name: Category;
  icon: ProductIcon;
  image: string;
  blurb: string;
}[] = [
  {
    name: "Smartphones",
    icon: "smartphone",
    image: "/images/categories/smartphones.jpg",
    blurb: "Flagships & everyday phones",
  },
  {
    name: "Laptops",
    icon: "laptop",
    image: "/images/categories/laptops.jpg",
    blurb: "Ultrabooks & work machines",
  },
  {
    name: "Audio",
    icon: "headphones",
    image: "/images/categories/audio.jpg",
    blurb: "Headphones, earbuds & speakers",
  },
  {
    name: "Smartwatches",
    icon: "watch",
    image: "/images/categories/smartwatches.jpg",
    blurb: "Fitness & smart wearables",
  },
];

/* -------------------------------------------------------------------------- */
/*  stores                                                                    */
/* -------------------------------------------------------------------------- */

export const mockStores: Store[] = [
  {
    id: "amazon",
    name: "Amazon.ae",
    short: "A",
    color: "#232f3e",
    text: "#ffffff",
    website: "https://www.amazon.ae",
    storeType: "Marketplace",
  },
  {
    id: "noon",
    name: "noon",
    short: "N",
    color: "#feee00",
    text: "#0f172a",
    website: "https://www.noon.com/uae-en/",
    storeType: "Marketplace",
  },
  {
    id: "sharaf",
    name: "Sharaf DG",
    short: "SD",
    color: "#e4002b",
    text: "#ffffff",
    website: "https://www.sharafdg.com",
    storeType: "Authorized Retailer",
  },
  {
    id: "jumbo",
    name: "Jumbo Electronics",
    short: "J",
    color: "#0057b8",
    text: "#ffffff",
    website: "https://www.jumbo.ae",
    storeType: "Authorized Retailer",
  },
  {
    id: "emax",
    name: "Emax",
    short: "E",
    color: "#e31e24",
    text: "#ffffff",
    website: "https://www.emaxme.com",
    storeType: "Authorized Retailer",
  },
  {
    id: "carrefour",
    name: "Carrefour UAE",
    short: "C",
    color: "#004e9f",
    text: "#ffffff",
    website: "https://www.carrefouruae.com",
    storeType: "Authorized Retailer",
  },
  {
    id: "apple",
    name: "Apple Store UAE",
    short: "A",
    color: "#111111",
    text: "#ffffff",
    website: "https://www.apple.com/ae/",
    storeType: "Authorized Retailer",
  },
  {
    id: "ecity",
    name: "Ecity",
    short: "EC",
    color: "#0f766e",
    text: "#ffffff",
    website: "https://www.ecity.ae",
    storeType: "Independent Store",
  },
  {
    id: "alfalak",
    name: "Al Falak Electronics",
    short: "AF",
    color: "#7c3aed",
    text: "#ffffff",
    website: "https://www.alfalak.com",
    storeType: "Independent Store",
  },
  {
    id: "gulftech",
    name: "Gulf Tech Traders",
    short: "GT",
    color: "#b45309",
    text: "#ffffff",
    website: "https://www.gulftechtraders.example",
    storeType: "Independent Store",
  },
  {
    id: "dubaitech",
    name: "Dubai Tech Hub",
    short: "DT",
    color: "#0369a1",
    text: "#ffffff",
    website: "https://www.dubaitechhub.example",
    storeType: "Independent Store",
  },
];

export const storeMap: Record<StoreKey, Store> = Object.fromEntries(
  mockStores.map((store) => [store.id, store]),
) as Record<StoreKey, Store>;

/* -------------------------------------------------------------------------- */
/*  shop_trust_records                                                        */
/* -------------------------------------------------------------------------- */

const trust = (
  storeId: StoreKey,
  sellerName: string,
  score: number,
  reviewCount: number,
  trustpilotRating: number,
  domainAgeYears: number,
  hasUaePhysicalAddress: boolean,
  userReportCount: number,
  sinceYear: number,
  fulfilment: string,
  breakdown: ShopTrustRecord["breakdown"],
): ShopTrustRecord => ({
  id: `trust-${storeId}`,
  storeId,
  sellerName,
  score,
  reviewCount,
  trustpilotRating,
  trustpilotProfileUrl: `https://www.trustpilot.com/review/${storeMap[storeId].website.replace(/^https?:\/\//, "").replace(/\/$/, "")}`,
  trustpilotSearchUrl: `https://www.trustpilot.com/search?query=${encodeURIComponent(sellerName)}`,
  hasUaePhysicalAddress,
  domainAgeYears,
  userReportCount,
  verified: true,
  sinceYear,
  fulfilment,
  breakdown,
});

export const mockShopTrustRecords: ShopTrustRecord[] = [
  trust("amazon", "Amazon.ae", 94, 12480, 4.6, 12, true, 6, 2019, "Fulfilled by Amazon", {
    reputation: 96,
    authenticity: 95,
    delivery: 93,
    returns: 92,
  }),
  trust("noon", "noon Express", 91, 8932, 4.5, 9, true, 11, 2017, "Fulfilled by noon", {
    reputation: 93,
    authenticity: 90,
    delivery: 92,
    returns: 88,
  }),
  trust("sharaf", "Sharaf DG", 88, 3204, 4.3, 21, true, 4, 2005, "Sold & delivered by Sharaf DG", {
    reputation: 91,
    authenticity: 89,
    delivery: 86,
    returns: 85,
  }),
  trust("jumbo", "Jumbo Electronics", 86, 1876, 4.2, 24, true, 5, 1974, "Sold & delivered by Jumbo", {
    reputation: 90,
    authenticity: 88,
    delivery: 82,
    returns: 84,
  }),
  trust("emax", "Emax", 84, 1402, 4.1, 18, true, 9, 1990, "Sold & delivered by Emax", {
    reputation: 87,
    authenticity: 85,
    delivery: 80,
    returns: 82,
  }),
  trust("carrefour", "Carrefour UAE", 82, 1120, 4.0, 17, true, 7, 1995, "Sold & delivered by Carrefour", {
    reputation: 88,
    authenticity: 84,
    delivery: 76,
    returns: 79,
  }),
  trust("apple", "Apple Store UAE", 97, 5210, 4.7, 14, true, 2, 2011, "Sold & delivered by Apple", {
    reputation: 98,
    authenticity: 99,
    delivery: 95,
    returns: 96,
  }),
  trust("ecity", "Ecity UAE", 83, 968, 4.0, 11, true, 14, 2012, "Sold & delivered by Ecity", {
    reputation: 86,
    authenticity: 82, delivery: 81, returns: 80,
  }),
  trust("alfalak", "Al Falak Electronics", 87, 1540, 4.2, 16, true, 8, 2008, "Sold & delivered by Al Falak", {
    reputation: 90,
    authenticity: 87, delivery: 84, returns: 83,
  }),
  trust("gulftech", "Gulf Tech Traders", 72, 214, 3.7, 3, false, 46, 2022, "Marketplace seller", {
    reputation: 70,
    authenticity: 68, delivery: 76, returns: 69,
  }),
  trust("dubaitech", "Dubai Tech Hub", 68, 96, 3.4, 2, false, 63, 2023, "Marketplace seller", {
    reputation: 65,
    authenticity: 62, delivery: 73, returns: 66,
  }),
];

export const shopTrustByStore = Object.fromEntries(
  mockShopTrustRecords.map((record) => [record.storeId, record]),
) as Record<StoreKey, ShopTrustRecord>;

/* -------------------------------------------------------------------------- */
/*  products                                                                  */
/* -------------------------------------------------------------------------- */

export const mockProducts: Product[] = [
  {
    id: "prd_iphone16",
    slug: "iphone-16-128gb",
    imageUrl: "/images/products/iphone-16.jpg",
    name: "Apple iPhone 16 128GB",
    exactModelNumber: "MYE73AA/A",
    gtinBarcode: "0195949045913",
    brand: "Apple",
    category: "Smartphones",
    icon: "smartphone",
    specs: ["A18 chip", '6.1" Super Retina XDR', "48MP Dual camera", "USB-C"],
    blurb:
      "Apple's 2024 flagship with the A18 chip, Camera Control and Apple Intelligence.",
    rating: 4.8,
    reviewCount: 1284,
    trending: true,
    tag: "Most compared",
  },
  {
    id: "prd_s25",
    slug: "samsung-galaxy-s25-256gb",
    imageUrl: "/images/products/galaxy-s25.jpg",
    name: "Samsung Galaxy S25 256GB",
    exactModelNumber: "SM-S931BZKA",
    gtinBarcode: "8806095853426",
    brand: "Samsung",
    category: "Smartphones",
    icon: "smartphone",
    specs: ["Snapdragon 8 Elite", '6.2" AMOLED 120Hz', "50MP triple camera", "4,000mAh"],
    blurb:
      "Compact Galaxy flagship with Galaxy AI, a 120Hz AMOLED display and all-day battery.",
    rating: 4.7,
    reviewCount: 932,
    trending: true,
  },
  {
    id: "prd_mba13",
    slug: "macbook-air-m3-13",
    imageUrl: "/images/products/macbook-air-m3.jpg",
    name: 'Apple MacBook Air 13" M3 (8GB/256GB)',
    exactModelNumber: "MRXV3AA/A",
    gtinBarcode: "0195949659927",
    brand: "Apple",
    category: "Laptops",
    icon: "laptop",
    specs: ["Apple M3 8-core", '13.6" Liquid Retina', "18-hour battery", "1.24 kg"],
    blurb:
      "Thin, silent and fast — the M3 MacBook Air is the everyday laptop benchmark.",
    rating: 4.9,
    reviewCount: 2210,
    trending: true,
    tag: "Best for work",
  },
  {
    id: "prd_xm5",
    slug: "sony-wh-1000xm5",
    imageUrl: "/images/products/sony-wh-1000xm5.jpg",
    name: "Sony WH-1000XM5 Wireless Headphones",
    exactModelNumber: "WH1000XM5B",
    gtinBarcode: "4548736132433",
    brand: "Sony",
    category: "Audio",
    icon: "headphones",
    specs: ["Industry-leading ANC", "30-hour battery", "LDAC hi-res audio", "Multipoint pairing"],
    blurb:
      "Sony's flagship noise-cancelling headphones, tuned for travel and focus.",
    rating: 4.8,
    reviewCount: 1675,
    trending: true,
    tag: "Editor's pick",
  },
  {
    id: "prd_aw10",
    slug: "apple-watch-series-10-42mm",
    imageUrl: "/images/products/apple-watch-series-10.jpg",
    name: "Apple Watch Series 10 42mm GPS",
    exactModelNumber: "MX3H3AA/A",
    gtinBarcode: "0195949671624",
    brand: "Apple",
    category: "Smartwatches",
    icon: "watch",
    specs: ["S10 chip", '1.9" LTPO3 display', "ECG & sleep apnoea alerts", "50m water resistant"],
    blurb:
      "The thinnest Apple Watch yet, with a larger wide-angle OLED display and faster charging.",
    rating: 4.8,
    reviewCount: 1103,
    trending: true,
  },
  {
    id: "prd_app2",
    slug: "airpods-pro-2-usbc",
    imageUrl: "/images/products/airpods-pro-2.jpg",
    name: "Apple AirPods Pro 2 (USB-C)",
    exactModelNumber: "MTJV3AA/A",
    gtinBarcode: "0194253396909",
    brand: "Apple",
    category: "Audio",
    icon: "headphones",
    specs: ["2x Active Noise Cancellation", "Adaptive Audio", "6-hour listening", "MagSafe case"],
    blurb:
      "Apple's best in-ear ANC earbuds with Adaptive Audio and a USB-C charging case.",
    rating: 4.7,
    reviewCount: 2480,
    trending: true,
  },
  {
    id: "prd_xps13",
    slug: "dell-xps-13-plus",
    imageUrl: "/images/products/dell-xps-13.jpg",
    name: "Dell XPS 13 Plus (i7/16GB/512GB)",
    exactModelNumber: "XPS13P-9340",
    gtinBarcode: "5397184777341",
    brand: "Dell",
    category: "Laptops",
    icon: "laptop",
    specs: ["Intel Core i7-1360P", '13.4" OLED touch', "16GB LPDDR5", "512GB SSD"],
    blurb:
      "A striking ultrabook with an edge-to-edge keyboard and a vivid 3.5K OLED panel.",
    rating: 4.5,
    reviewCount: 684,
    trending: false,
  },
  {
    id: "prd_gw7",
    slug: "samsung-galaxy-watch-7-44mm",
    imageUrl: "/images/products/galaxy-watch-7.jpg",
    name: "Samsung Galaxy Watch 7 44mm",
    exactModelNumber: "SM-L300NZSA",
    gtinBarcode: "8806095576035",
    brand: "Samsung",
    category: "Smartwatches",
    icon: "watch",
    specs: ["Exynos W1000", '1.5" AMOLED', "BioActive health sensor", "Dual-band GPS"],
    blurb:
      "Samsung's AI-powered smartwatch with advanced sleep coaching and dual-band GPS.",
    rating: 4.5,
    reviewCount: 742,
    trending: false,
  },
];

/* -------------------------------------------------------------------------- */
/*  offers                                                                    */
/* -------------------------------------------------------------------------- */

type OfferInput = {
  id: string;
  productSlug: string;
  storeId: StoreKey;
  storeType: StoreType;
  condition: Offer["condition"];
  basePriceAed: number;
  shippingAed: number;
  vatIncluded?: boolean;
  warrantyType: WarrantyType;
  inStock?: boolean;
  stockNote?: string;
  minutesAgo: number;
};

const offer = (input: OfferInput): Offer => {
  const store = storeMap[input.storeId];
  const product = mockProducts.find((item) => item.slug === input.productSlug);
  return {
    id: input.id,
    productSlug: input.productSlug,
    storeId: input.storeId,
    storeType: input.storeType,
    condition: input.condition,
    basePriceAed: input.basePriceAed,
    shippingAed: input.shippingAed,
    vatIncluded: input.vatIncluded ?? true,
    warrantyType: input.warrantyType,
    inStock: input.inStock ?? true,
    stockNote: input.stockNote,
    lastVerifiedAt: minutesAgo(input.minutesAgo),
    affiliateUrl: affiliate(store, product?.name ?? input.productSlug),
    isSearchLink: true,
  };
};

export const mockOffers: Offer[] = [
  /* iPhone 16 128GB */
  offer({ id: "off_iphone_amazon", productSlug: "iphone-16-128gb", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 3199, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 10 }),
  offer({ id: "off_iphone_noon", productSlug: "iphone-16-128gb", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 3249, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 14 }),
  offer({ id: "off_iphone_sharaf", productSlug: "iphone-16-128gb", storeId: "sharaf", storeType: "Authorized Retailer", condition: "New", basePriceAed: 3299, shippingAed: 15, warrantyType: "UAE Official Warranty", minutesAgo: 22 }),
  offer({ id: "off_iphone_ecity", productSlug: "iphone-16-128gb", storeId: "ecity", storeType: "Independent Store", condition: "New", basePriceAed: 3049, shippingAed: 20, warrantyType: "Seller Warranty", minutesAgo: 31 }),
  offer({ id: "off_iphone_gulftech", productSlug: "iphone-16-128gb", storeId: "gulftech", storeType: "Independent Store", condition: "Refurbished", basePriceAed: 2599, shippingAed: 35, warrantyType: "Seller Warranty", inStock: false, stockNote: "Restocking in 2–3 weeks", minutesAgo: 48 }),

  /* Galaxy S25 256GB */
  offer({ id: "off_s25_noon", productSlug: "samsung-galaxy-s25-256gb", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 3149, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 8 }),
  offer({ id: "off_s25_amazon", productSlug: "samsung-galaxy-s25-256gb", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 3199, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 12 }),
  offer({ id: "off_s25_jumbo", productSlug: "samsung-galaxy-s25-256gb", storeId: "jumbo", storeType: "Authorized Retailer", condition: "New", basePriceAed: 3249, shippingAed: 10, warrantyType: "UAE Official Warranty", minutesAgo: 18 }),
  offer({ id: "off_s25_alfalak", productSlug: "samsung-galaxy-s25-256gb", storeId: "alfalak", storeType: "Independent Store", condition: "New", basePriceAed: 2999, shippingAed: 25, warrantyType: "International", minutesAgo: 27 }),
  offer({ id: "off_s25_emax", productSlug: "samsung-galaxy-s25-256gb", storeId: "emax", storeType: "Authorized Retailer", condition: "New", basePriceAed: 3099, shippingAed: 0, warrantyType: "UAE Official Warranty", inStock: false, stockNote: "Awaiting stock", minutesAgo: 44 }),

  /* MacBook Air 13" M3 */
  offer({ id: "off_mba_amazon", productSlug: "macbook-air-m3-13", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 3899, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 6 }),
  offer({ id: "off_mba_sharaf", productSlug: "macbook-air-m3-13", storeId: "sharaf", storeType: "Authorized Retailer", condition: "New", basePriceAed: 3949, shippingAed: 20, warrantyType: "UAE Official Warranty", minutesAgo: 16 }),
  offer({ id: "off_mba_noon", productSlug: "macbook-air-m3-13", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 3999, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 21 }),
  offer({ id: "off_mba_dubaitech", productSlug: "macbook-air-m3-13", storeId: "dubaitech", storeType: "Independent Store", condition: "New", basePriceAed: 3599, shippingAed: 30, vatIncluded: false, warrantyType: "International", minutesAgo: 34 }),
  offer({ id: "off_mba_ecity", productSlug: "macbook-air-m3-13", storeId: "ecity", storeType: "Independent Store", condition: "Refurbished", basePriceAed: 3299, shippingAed: 0, warrantyType: "Seller Warranty", inStock: false, stockNote: "Sold out this week", minutesAgo: 52 }),

  /* Sony WH-1000XM5 */
  offer({ id: "off_xm5_noon", productSlug: "sony-wh-1000xm5", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 1199, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 9 }),
  offer({ id: "off_xm5_amazon", productSlug: "sony-wh-1000xm5", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 1249, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 13 }),
  offer({ id: "off_xm5_carrefour", productSlug: "sony-wh-1000xm5", storeId: "carrefour", storeType: "Authorized Retailer", condition: "New", basePriceAed: 1279, shippingAed: 12, warrantyType: "UAE Official Warranty", minutesAgo: 19 }),
  offer({ id: "off_xm5_gulftech", productSlug: "sony-wh-1000xm5", storeId: "gulftech", storeType: "Independent Store", condition: "New", basePriceAed: 1099, shippingAed: 25, warrantyType: "International", minutesAgo: 29 }),
  offer({ id: "off_xm5_ecity", productSlug: "sony-wh-1000xm5", storeId: "ecity", storeType: "Independent Store", condition: "Refurbished", basePriceAed: 1049, shippingAed: 0, warrantyType: "Seller Warranty", inStock: false, stockNote: "No confirmed restock", minutesAgo: 55 }),

  /* Apple Watch Series 10 42mm */
  offer({ id: "off_aw10_amazon", productSlug: "apple-watch-series-10-42mm", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 1449, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 11 }),
  offer({ id: "off_aw10_noon", productSlug: "apple-watch-series-10-42mm", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 1479, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 15 }),
  offer({ id: "off_aw10_sharaf", productSlug: "apple-watch-series-10-42mm", storeId: "sharaf", storeType: "Authorized Retailer", condition: "New", basePriceAed: 1499, shippingAed: 15, warrantyType: "UAE Official Warranty", minutesAgo: 23 }),
  offer({ id: "off_aw10_apple", productSlug: "apple-watch-series-10-42mm", storeId: "apple", storeType: "Authorized Retailer", condition: "New", basePriceAed: 1599, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 40 }),
  offer({ id: "off_aw10_alfalak", productSlug: "apple-watch-series-10-42mm", storeId: "alfalak", storeType: "Independent Store", condition: "New", basePriceAed: 1399, shippingAed: 20, warrantyType: "Seller Warranty", minutesAgo: 26 }),

  /* AirPods Pro 2 USB-C */
  offer({ id: "off_app2_amazon", productSlug: "airpods-pro-2-usbc", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 799, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 7 }),
  offer({ id: "off_app2_noon", productSlug: "airpods-pro-2-usbc", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 829, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 12 }),
  offer({ id: "off_app2_carrefour", productSlug: "airpods-pro-2-usbc", storeId: "carrefour", storeType: "Authorized Retailer", condition: "New", basePriceAed: 849, shippingAed: 10, warrantyType: "UAE Official Warranty", minutesAgo: 17 }),
  offer({ id: "off_app2_jumbo", productSlug: "airpods-pro-2-usbc", storeId: "jumbo", storeType: "Authorized Retailer", condition: "New", basePriceAed: 869, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 24 }),
  offer({ id: "off_app2_ecity", productSlug: "airpods-pro-2-usbc", storeId: "ecity", storeType: "Independent Store", condition: "New", basePriceAed: 769, shippingAed: 15, warrantyType: "International", minutesAgo: 32 }),

  /* Dell XPS 13 Plus */
  offer({ id: "off_xps_jumbo", productSlug: "dell-xps-13-plus", storeId: "jumbo", storeType: "Authorized Retailer", condition: "New", basePriceAed: 4499, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 14 }),
  offer({ id: "off_xps_amazon", productSlug: "dell-xps-13-plus", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 4599, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 20 }),
  offer({ id: "off_xps_sharaf", productSlug: "dell-xps-13-plus", storeId: "sharaf", storeType: "Authorized Retailer", condition: "New", basePriceAed: 4649, shippingAed: 25, warrantyType: "UAE Official Warranty", minutesAgo: 28 }),
  offer({ id: "off_xps_ecity", productSlug: "dell-xps-13-plus", storeId: "ecity", storeType: "Independent Store", condition: "New", basePriceAed: 4299, shippingAed: 30, warrantyType: "Seller Warranty", minutesAgo: 36 }),
  offer({ id: "off_xps_gulftech", productSlug: "dell-xps-13-plus", storeId: "gulftech", storeType: "Independent Store", condition: "New", basePriceAed: 4199, shippingAed: 0, vatIncluded: false, warrantyType: "International", inStock: false, stockNote: "Awaiting import clearance", minutesAgo: 58 }),

  /* Galaxy Watch 7 44mm */
  offer({ id: "off_gw7_noon", productSlug: "samsung-galaxy-watch-7-44mm", storeId: "noon", storeType: "Marketplace", condition: "New", basePriceAed: 949, shippingAed: 0, warrantyType: "Seller Warranty", minutesAgo: 10 }),
  offer({ id: "off_gw7_amazon", productSlug: "samsung-galaxy-watch-7-44mm", storeId: "amazon", storeType: "Marketplace", condition: "New", basePriceAed: 979, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 14 }),
  offer({ id: "off_gw7_emax", productSlug: "samsung-galaxy-watch-7-44mm", storeId: "emax", storeType: "Authorized Retailer", condition: "New", basePriceAed: 999, shippingAed: 12, warrantyType: "UAE Official Warranty", minutesAgo: 22 }),
  offer({ id: "off_gw7_sharaf", productSlug: "samsung-galaxy-watch-7-44mm", storeId: "sharaf", storeType: "Authorized Retailer", condition: "New", basePriceAed: 1029, shippingAed: 0, warrantyType: "UAE Official Warranty", minutesAgo: 29 }),
  offer({ id: "off_gw7_alfalak", productSlug: "samsung-galaxy-watch-7-44mm", storeId: "alfalak", storeType: "Independent Store", condition: "New", basePriceAed: 899, shippingAed: 20, warrantyType: "Seller Warranty", minutesAgo: 33 }),
];

/* -------------------------------------------------------------------------- */
/*  query helpers (replace with Supabase queries later)                       */
/* -------------------------------------------------------------------------- */

const joinOffer = (row: Offer): OfferWithStore => ({
  ...row,
  store: storeMap[row.storeId],
  shopTrust: shopTrustByStore[row.storeId],
});

export const getOffersForProduct = (slug: string): OfferWithStore[] =>
  mockOffers.filter((row) => row.productSlug === slug).map(joinOffer);

export const getProduct = (slug: string): Product | undefined =>
  mockProducts.find((product) => product.slug === slug);

export const getProductView = (slug: string): ProductWithOffers | undefined => {
  const product = getProduct(slug);
  if (!product) return undefined;
  return { ...product, offers: getOffersForProduct(slug) };
};

export const productViews: ProductWithOffers[] = mockProducts.map((product) => ({
  ...product,
  offers: getOffersForProduct(product.slug),
}));

export const trendingProducts: ProductWithOffers[] = productViews.filter(
  (product) => product.trending,
);

export const totalCost = (offer: Offer) =>
  offer.totalPriceAed ?? offer.basePriceAed + offer.shippingAed;

/** Cheapest offer, preferring in-stock offers. */
export const lowestOffer = (product: ProductWithOffers): OfferWithStore => {
  const inStock = product.offers.filter((offer) => offer.inStock);
  const pool = inStock.length ? inStock : product.offers;
  return [...pool].sort((a, b) => totalCost(a) - totalCost(b))[0];
};

export const lowestTotal = (product: ProductWithOffers) => totalCost(lowestOffer(product));

export const priceRange = (product: ProductWithOffers) => {
  const inStock = product.offers.filter((offer) => offer.inStock);
  const pool = inStock.length ? inStock : product.offers;
  const totals = pool.map(totalCost);
  return { min: Math.min(...totals), max: Math.max(...totals) };
};

export const searchProductViews = (query: string): ProductWithOffers[] => {
  const term = query.trim().toLowerCase();
  if (!term) return productViews;
  return productViews.filter((product) =>
    [
      product.name,
      product.brand,
      product.category,
      product.exactModelNumber,
      product.gtinBarcode,
      ...product.specs,
    ]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
};

export const formatAED = (value: number) =>
  `AED ${new Intl.NumberFormat("en-US").format(value)}`;

export const shippingLabel = (shipping: number) =>
  shipping === 0 ? "Free" : formatAED(shipping);

export const formatVerifiedAt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Asia/Dubai",
  }).format(new Date(iso));

/** Relative label computed against the fixed sample "now". */
export const verifiedAgoLabel = (iso: string) => {
  const minutes = Math.max(
    1,
    Math.round((SAMPLE_NOW.getTime() - new Date(iso).getTime()) / 60_000),
  );
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.round(minutes / 60);
  return `${hours} hr${hours === 1 ? "" : "s"} ago`;
};

export const warrantyShortLabel = (warranty: Offer["warrantyType"]) =>
  warranty === "UAE Official Warranty" ? "UAE Warranty" : warranty;

/** Relative label against the real clock — used for live/cached offers. */
export const timeAgoFromNow = (iso?: string | null, now = Date.now()) => {
  if (!iso) return "just now";
  const diffMs = now - new Date(iso).getTime();
  if (!Number.isFinite(diffMs) || diffMs < 60_000) return "just now";
  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `${minutes} min${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
};

export const freshnessHeadline = (
  source: "cache" | "live" | "fallback",
  fetchedAt?: string | null,
) => {
  if (source === "live") {
    return `Live UAE Prices · Updated ${timeAgoFromNow(fetchedAt)}`;
  }
  if (source === "cache") {
    return `Verified Cache · Updated ${timeAgoFromNow(fetchedAt)}`;
  }
  return "Sample data · UAE";
};

/** Per-offer verification line, live-aware. */
export const offerVerificationLabel = (offer: Pick<Offer, "lastVerifiedAt" | "isLive">) =>
  offer.isLive
    ? `Live price · Updated ${timeAgoFromNow(offer.lastVerifiedAt)}`
    : `Sample data · Verified ${formatVerifiedAt(offer.lastVerifiedAt)} GST (${verifiedAgoLabel(offer.lastVerifiedAt)})`;
