export type Category = "Smartphones" | "Laptops" | "Audio" | "Smartwatches";

export type Condition = "New" | "Refurbished";

export type StoreKey =
  | "amazon"
  | "noon"
  | "sharaf"
  | "jumbo"
  | "emax"
  | "carrefour"
  | "apple";

export type ProductIcon = "smartphone" | "laptop" | "headphones" | "watch";

export interface Store {
  key: StoreKey;
  name: string;
  short: string;
  color: string;
  text: string;
  website: string;
}

export interface Seller {
  name: string;
  score: number;
  reviews: number;
  trustpilot: number;
  verified: boolean;
  since: number;
  fulfilment: string;
  breakdown: {
    reputation: number;
    authenticity: number;
    delivery: number;
    returns: number;
  };
}

export interface Offer {
  id: string;
  store: StoreKey;
  condition: Condition;
  basePrice: number;
  shipping: number;
  stock: string;
  updatedMinutes: number;
  seller: Seller;
}

export interface Product {
  slug: string;
  name: string;
  brand: string;
  category: Category;
  icon: ProductIcon;
  specs: string[];
  blurb: string;
  rating: number;
  reviews: number;
  offers: Offer[];
  trending: boolean;
  tag?: string;
}

export const categories: { name: Category; icon: ProductIcon }[] = [
  { name: "Smartphones", icon: "smartphone" },
  { name: "Laptops", icon: "laptop" },
  { name: "Audio", icon: "headphones" },
  { name: "Smartwatches", icon: "watch" },
];

export const stores: Record<StoreKey, Store> = {
  amazon: {
    key: "amazon",
    name: "Amazon.ae",
    short: "A",
    color: "#232f3e",
    text: "#ffffff",
    website: "https://www.amazon.ae",
  },
  noon: {
    key: "noon",
    name: "Noon",
    short: "N",
    color: "#feee00",
    text: "#0f172a",
    website: "https://www.noon.com/uae-en/",
  },
  sharaf: {
    key: "sharaf",
    name: "Sharaf DG",
    short: "SD",
    color: "#e4002b",
    text: "#ffffff",
    website: "https://www.sharafdg.com",
  },
  jumbo: {
    key: "jumbo",
    name: "Jumbo Electronics",
    short: "J",
    color: "#0057b8",
    text: "#ffffff",
    website: "https://www.jumbo.ae",
  },
  emax: {
    key: "emax",
    name: "Emax",
    short: "E",
    color: "#e31e24",
    text: "#ffffff",
    website: "https://www.emaxme.com",
  },
  carrefour: {
    key: "carrefour",
    name: "Carrefour UAE",
    short: "C",
    color: "#004e9f",
    text: "#ffffff",
    website: "https://www.carrefouruae.com",
  },
  apple: {
    key: "apple",
    name: "Apple Store UAE",
    short: "A",
    color: "#111111",
    text: "#ffffff",
    website: "https://www.apple.com/ae/",
  },
};

const seller = (
  name: string,
  score: number,
  reviews: number,
  trustpilot: number,
  since: number,
  fulfilment: string,
  breakdown: Seller["breakdown"],
): Seller => ({
  name,
  score,
  reviews,
  trustpilot,
  verified: true,
  since,
  fulfilment,
  breakdown,
});

const amazonSeller = seller(
  "Amazon.ae",
  94,
  12480,
  4.6,
  2019,
  "Fulfilled by Amazon",
  { reputation: 96, authenticity: 95, delivery: 93, returns: 92 },
);

const amazonRenewed = seller(
  "Amazon Renewed",
  81,
  2140,
  4.1,
  2021,
  "Fulfilled by Amazon",
  { reputation: 84, authenticity: 79, delivery: 83, returns: 78 },
);

const noonSeller = seller(
  "noon Express",
  91,
  8932,
  4.5,
  2017,
  "Fulfilled by noon",
  { reputation: 93, authenticity: 90, delivery: 92, returns: 88 },
);

const noonRenewed = seller(
  "Renewed Tech UAE",
  76,
  864,
  3.9,
  2022,
  "Marketplace seller",
  { reputation: 78, authenticity: 73, delivery: 80, returns: 71 },
);

const sharafSeller = seller(
  "Sharaf DG",
  88,
  3204,
  4.3,
  2005,
  "Sold & delivered by Sharaf DG",
  { reputation: 91, authenticity: 89, delivery: 86, returns: 85 },
);

const jumboSeller = seller(
  "Jumbo Electronics",
  86,
  1876,
  4.2,
  1974,
  "Sold & delivered by Jumbo",
  { reputation: 90, authenticity: 88, delivery: 82, returns: 84 },
);

const emaxSeller = seller(
  "Emax",
  84,
  1402,
  4.1,
  1990,
  "Sold & delivered by Emax",
  { reputation: 87, authenticity: 85, delivery: 80, returns: 82 },
);

const carrefourSeller = seller(
  "Carrefour UAE",
  82,
  1120,
  4.0,
  1995,
  "Sold & delivered by Carrefour",
  { reputation: 88, authenticity: 84, delivery: 76, returns: 79 },
);

const appleSeller = seller(
  "Apple Store UAE",
  97,
  5210,
  4.7,
  2011,
  "Sold & delivered by Apple",
  { reputation: 98, authenticity: 99, delivery: 95, returns: 96 },
);

export const products: Product[] = [
  {
    slug: "iphone-16-128gb",
    name: "Apple iPhone 16 128GB",
    brand: "Apple",
    category: "Smartphones",
    icon: "smartphone",
    specs: ["A18 chip", '6.1" Super Retina XDR', "48MP Dual camera", "USB-C"],
    blurb:
      "Apple's 2024 flagship with the A18 chip, Camera Control and Apple Intelligence.",
    rating: 4.8,
    reviews: 1284,
    trending: true,
    tag: "Most compared",
    offers: [
      {
        id: "iphone-16-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 3199,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 10,
        seller: amazonSeller,
      },
      {
        id: "iphone-16-noon",
        store: "noon",
        condition: "New",
        basePrice: 3249,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 14,
        seller: noonSeller,
      },
      {
        id: "iphone-16-sharaf",
        store: "sharaf",
        condition: "New",
        basePrice: 3299,
        shipping: 15,
        stock: "In stock",
        updatedMinutes: 22,
        seller: sharafSeller,
      },
      {
        id: "iphone-16-renewed",
        store: "noon",
        condition: "Refurbished",
        basePrice: 2749,
        shipping: 25,
        stock: "Only 3 left",
        updatedMinutes: 35,
        seller: noonRenewed,
      },
    ],
  },
  {
    slug: "samsung-galaxy-s25-256gb",
    name: "Samsung Galaxy S25 256GB",
    brand: "Samsung",
    category: "Smartphones",
    icon: "smartphone",
    specs: ["Snapdragon 8 Elite", '6.2" AMOLED 120Hz', "50MP triple camera", "4,000mAh"],
    blurb:
      "Compact Galaxy flagship with Galaxy AI, a 120Hz AMOLED display and all-day battery.",
    rating: 4.7,
    reviews: 932,
    trending: true,
    offers: [
      {
        id: "s25-noon",
        store: "noon",
        condition: "New",
        basePrice: 3149,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 8,
        seller: noonSeller,
      },
      {
        id: "s25-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 3199,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 12,
        seller: amazonSeller,
      },
      {
        id: "s25-jumbo",
        store: "jumbo",
        condition: "New",
        basePrice: 3249,
        shipping: 10,
        stock: "In stock",
        updatedMinutes: 18,
        seller: jumboSeller,
      },
      {
        id: "s25-emax",
        store: "emax",
        condition: "New",
        basePrice: 3299,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 26,
        seller: emaxSeller,
      },
    ],
  },
  {
    slug: "macbook-air-m3-13",
    name: 'Apple MacBook Air 13" M3 (8GB/256GB)',
    brand: "Apple",
    category: "Laptops",
    icon: "laptop",
    specs: ["Apple M3 8-core", '13.6" Liquid Retina', "18-hour battery", "1.24 kg"],
    blurb:
      "Thin, silent and fast — the M3 MacBook Air is the everyday laptop benchmark.",
    rating: 4.9,
    reviews: 2210,
    trending: true,
    tag: "Best for work",
    offers: [
      {
        id: "mba-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 3899,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 6,
        seller: amazonSeller,
      },
      {
        id: "mba-sharaf",
        store: "sharaf",
        condition: "New",
        basePrice: 3949,
        shipping: 20,
        stock: "In stock",
        updatedMinutes: 16,
        seller: sharafSeller,
      },
      {
        id: "mba-noon",
        store: "noon",
        condition: "New",
        basePrice: 3999,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 21,
        seller: noonSeller,
      },
      {
        id: "mba-renewed",
        store: "noon",
        condition: "Refurbished",
        basePrice: 3499,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 38,
        seller: noonRenewed,
      },
    ],
  },
  {
    slug: "sony-wh-1000xm5",
    name: "Sony WH-1000XM5 Wireless Headphones",
    brand: "Sony",
    category: "Audio",
    icon: "headphones",
    specs: ["Industry-leading ANC", "30-hour battery", "LDAC hi-res audio", "Multipoint pairing"],
    blurb:
      "Sony's flagship noise-cancelling headphones, tuned for travel and focus.",
    rating: 4.8,
    reviews: 1675,
    trending: true,
    tag: "Editor's pick",
    offers: [
      {
        id: "xm5-noon",
        store: "noon",
        condition: "New",
        basePrice: 1199,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 9,
        seller: noonSeller,
      },
      {
        id: "xm5-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 1249,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 13,
        seller: amazonSeller,
      },
      {
        id: "xm5-carrefour",
        store: "carrefour",
        condition: "New",
        basePrice: 1279,
        shipping: 12,
        stock: "In stock",
        updatedMinutes: 19,
        seller: carrefourSeller,
      },
      {
        id: "xm5-renewed",
        store: "amazon",
        condition: "Refurbished",
        basePrice: 1049,
        shipping: 0,
        stock: "Only 5 left",
        updatedMinutes: 41,
        seller: amazonRenewed,
      },
    ],
  },
  {
    slug: "apple-watch-series-10-42mm",
    name: "Apple Watch Series 10 42mm GPS",
    brand: "Apple",
    category: "Smartwatches",
    icon: "watch",
    specs: ["S10 chip", '1.9" LTPO3 display', "ECG & sleep apnoea alerts", "50m water resistant"],
    blurb:
      "The thinnest Apple Watch yet, with a larger wide-angle OLED display and faster charging.",
    rating: 4.8,
    reviews: 1103,
    trending: true,
    offers: [
      {
        id: "aw10-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 1449,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 11,
        seller: amazonSeller,
      },
      {
        id: "aw10-noon",
        store: "noon",
        condition: "New",
        basePrice: 1479,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 15,
        seller: noonSeller,
      },
      {
        id: "aw10-sharaf",
        store: "sharaf",
        condition: "New",
        basePrice: 1499,
        shipping: 15,
        stock: "In stock",
        updatedMinutes: 23,
        seller: sharafSeller,
      },
      {
        id: "aw10-apple",
        store: "apple",
        condition: "New",
        basePrice: 1599,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 40,
        seller: appleSeller,
      },
    ],
  },
  {
    slug: "airpods-pro-2-usbc",
    name: "Apple AirPods Pro 2 (USB-C)",
    brand: "Apple",
    category: "Audio",
    icon: "headphones",
    specs: ["2x Active Noise Cancellation", "Adaptive Audio", "6-hour listening", "MagSafe case"],
    blurb:
      "Apple's best in-ear ANC earbuds with Adaptive Audio and a USB-C charging case.",
    rating: 4.7,
    reviews: 2480,
    trending: true,
    offers: [
      {
        id: "app2-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 799,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 7,
        seller: amazonSeller,
      },
      {
        id: "app2-noon",
        store: "noon",
        condition: "New",
        basePrice: 829,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 12,
        seller: noonSeller,
      },
      {
        id: "app2-carrefour",
        store: "carrefour",
        condition: "New",
        basePrice: 849,
        shipping: 10,
        stock: "In stock",
        updatedMinutes: 17,
        seller: carrefourSeller,
      },
      {
        id: "app2-jumbo",
        store: "jumbo",
        condition: "New",
        basePrice: 869,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 24,
        seller: jumboSeller,
      },
    ],
  },
  {
    slug: "dell-xps-13-plus",
    name: "Dell XPS 13 Plus (i7/16GB/512GB)",
    brand: "Dell",
    category: "Laptops",
    icon: "laptop",
    specs: ["Intel Core i7-1360P", '13.4" OLED touch', "16GB LPDDR5", "512GB SSD"],
    blurb:
      "A striking ultrabook with an edge-to-edge keyboard and a vivid 3.5K OLED panel.",
    rating: 4.5,
    reviews: 684,
    trending: false,
    offers: [
      {
        id: "xps-jumbo",
        store: "jumbo",
        condition: "New",
        basePrice: 4499,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 14,
        seller: jumboSeller,
      },
      {
        id: "xps-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 4599,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 20,
        seller: amazonSeller,
      },
      {
        id: "xps-sharaf",
        store: "sharaf",
        condition: "New",
        basePrice: 4649,
        shipping: 25,
        stock: "In stock",
        updatedMinutes: 28,
        seller: sharafSeller,
      },
      {
        id: "xps-noon",
        store: "noon",
        condition: "New",
        basePrice: 4699,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 33,
        seller: noonSeller,
      },
    ],
  },
  {
    slug: "samsung-galaxy-watch-7-44mm",
    name: "Samsung Galaxy Watch 7 44mm",
    brand: "Samsung",
    category: "Smartwatches",
    icon: "watch",
    specs: ["Exynos W1000", '1.5" AMOLED', "BioActive health sensor", "Dual-band GPS"],
    blurb:
      "Samsung's AI-powered smartwatch with advanced sleep coaching and dual-band GPS.",
    rating: 4.5,
    reviews: 742,
    trending: false,
    offers: [
      {
        id: "gw7-noon",
        store: "noon",
        condition: "New",
        basePrice: 949,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 10,
        seller: noonSeller,
      },
      {
        id: "gw7-amazon",
        store: "amazon",
        condition: "New",
        basePrice: 979,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 14,
        seller: amazonSeller,
      },
      {
        id: "gw7-emax",
        store: "emax",
        condition: "New",
        basePrice: 999,
        shipping: 12,
        stock: "In stock",
        updatedMinutes: 22,
        seller: emaxSeller,
      },
      {
        id: "gw7-sharaf",
        store: "sharaf",
        condition: "New",
        basePrice: 1029,
        shipping: 0,
        stock: "In stock",
        updatedMinutes: 29,
        seller: sharafSeller,
      },
    ],
  },
];

export const trendingProducts = products.filter((product) => product.trending);

export const totalCost = (offer: Offer) => offer.basePrice + offer.shipping;

export const lowestOffer = (product: Product) =>
  [...product.offers].sort((a, b) => totalCost(a) - totalCost(b))[0];

export const lowestTotal = (product: Product) => totalCost(lowestOffer(product));

export const priceRange = (product: Product) => {
  const totals = product.offers.map(totalCost);
  return { min: Math.min(...totals), max: Math.max(...totals) };
};

export const getProduct = (slug: string) =>
  products.find((product) => product.slug === slug);

export const formatAED = (value: number) =>
  `AED ${new Intl.NumberFormat("en-US").format(value)}`;

export const shippingLabel = (shipping: number) =>
  shipping === 0 ? "Free" : formatAED(shipping);

export const updatedLabel = (minutes: number) =>
  minutes < 60
    ? `Updated ${minutes} min${minutes === 1 ? "" : "s"} ago`
    : `Updated ${Math.round(minutes / 60)} hr${minutes < 120 ? "" : "s"} ago`;

export const searchProducts = (query: string) => {
  const term = query.trim().toLowerCase();
  if (!term) return products;
  return products.filter((product) =>
    [product.name, product.brand, product.category, ...product.specs]
      .join(" ")
      .toLowerCase()
      .includes(term),
  );
};

export const productSearchHref = (product: Product) => `/product/${product.slug}`;
