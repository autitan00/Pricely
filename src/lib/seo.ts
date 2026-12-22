import type { Metadata } from "next";

import type { Guide } from "@/lib/guides";
import {
  formatAED,
  lowestOffer,
  lowestTotal,
  priceRange,
  totalCost,
} from "@/lib/mock-data";
import {
  absoluteUrl,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/site-config";
import type { ProductWithOffers } from "@/types/pricely";

const MONTHS: Record<string, string> = {
  January: "01",
  February: "02",
  March: "03",
  April: "04",
  May: "05",
  June: "06",
  July: "07",
  August: "08",
  September: "09",
  October: "10",
  November: "11",
  December: "12",
};

function updatedToIsoMonth(updated: string): string | undefined {
  const match = updated.trim().match(/^([A-Za-z]+)\s+(\d{4})$/);
  if (!match) return undefined;
  const month = MONTHS[match[1]];
  return month ? `${match[2]}-${month}` : undefined;
}

export function createMetadata({
  title,
  description,
  path,
  type = "website",
}: {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
}): Metadata {
  const socialImage = {
    url: absoluteUrl("/opengraph-image"),
    width: 1200,
    height: 630,
    alt: `${SITE_NAME} — ${SITE_TAGLINE}`,
  };

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      locale: "en_AE",
      type,
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage.url],
    },
  };
}

export function organizationSchema(): Record<string, unknown> {
  return {
    "@type": "Organization",
    "@id": `${SITE_URL}/#organization`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    logo: {
      "@type": "ImageObject",
      url: absoluteUrl("/icon.svg"),
    },
  };
}

export function websiteSchema(): Record<string, unknown> {
  return {
    "@type": "WebSite",
    "@id": `${SITE_URL}/#website`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    inLanguage: "en-AE",
    publisher: { "@id": `${SITE_URL}/#organization` },
    potentialAction: {
      "@type": "SearchAction",
      target: {
        "@type": "EntryPoint",
        urlTemplate: `${SITE_URL}/search?q={search_term_string}`,
      },
      "query-input": "required name=search_term_string",
    },
  };
}

export function homepageSchema(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [organizationSchema(), websiteSchema()],
  };
}

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export function breadcrumbSchema(
  items: BreadcrumbItem[],
): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function guideSchema(guide: Guide): Record<string, unknown> {
  const url = absoluteUrl(`/guides/${guide.slug}`);
  const dateModified = updatedToIsoMonth(guide.updated);

  const article: Record<string, unknown> = {
    "@type": "Article",
    "@id": `${url}#article`,
    headline: guide.title,
    description: guide.excerpt,
    articleSection: guide.category,
    inLanguage: "en-AE",
    url,
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": url,
    },
    image: [absoluteUrl("/opengraph-image")],
    author: {
      "@type": "Organization",
      name: SITE_NAME,
      url: SITE_URL,
    },
    publisher: {
      "@type": "Organization",
      name: SITE_NAME,
      logo: {
        "@type": "ImageObject",
        url: absoluteUrl("/icon.svg"),
      },
    },
    isPartOf: {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
    },
  };

  if (dateModified) {
    article.dateModified = dateModified;
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      article,
      breadcrumbSchema([
        { name: "Home", path: "/" },
        { name: "Shopping Guides", path: "/guides" },
        { name: guide.title, path: `/guides/${guide.slug}` },
      ]),
    ].map((node) => {
      if ("@context" in node) {
        const { "@context": _context, ...rest } = node;
        return rest;
      }
      return node;
    }),
  };
}

export function productBreadcrumbSchema({
  productName,
  slug,
  category,
}: {
  productName: string;
  slug: string;
  category?: string;
}): Record<string, unknown> {
  const items: BreadcrumbItem[] = [{ name: "Home", path: "/" }];
  if (category) {
    items.push({
      name: category,
      path: `/search?category=${encodeURIComponent(category)}`,
    });
  }
  items.push({ name: productName, path: `/product/${slug}` });
  return breadcrumbSchema(items);
}

export function liveProductSchema(
  product: ProductWithOffers,
): Record<string, unknown> | null {
  if (product.offers.length === 0) return null;

  const url = absoluteUrl(`/product/${product.slug}`);
  const best = lowestOffer(product);
  const range = priceRange(product);

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.blurb,
    url,
    brand: {
      "@type": "Brand",
      name: product.brand,
    },
    category: product.category,
    ...(product.imageUrl ? { image: [product.imageUrl] } : {}),
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "AED",
      lowPrice: totalCost(best),
      highPrice: range.max,
      offerCount: product.offers.length,
      url,
    },
  };
}

export function productMetadataDescription(
  product: ProductWithOffers | undefined,
  name: string,
): string {
  if (!product) {
    return `Compare live UAE retailer offers for the ${name} in AED, ranked by total landed cost with shipping included and seller trust checks.`;
  }
  return `Compare ${product.offers.length} UAE retailer offers for the ${product.name} from ${formatAED(lowestTotal(product))} total landed cost, with shipping included and seller trust checks.`;
}
