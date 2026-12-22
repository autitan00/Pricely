import type { Metadata } from "next";
import { cache } from "react";

import { ProductLiveShell } from "@/components/product-live-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { getProductView, productViews } from "@/lib/mock-data";
import {
  createMetadata,
  productBreadcrumbSchema,
  productMetadataDescription,
} from "@/lib/seo";

const getProductForSlug = cache((slug: string) => getProductView(slug));

function humanizeSlug(slug: string): string {
  let decoded = slug;
  try {
    decoded = decodeURIComponent(slug);
  } catch {
    decoded = slug;
  }
  const name = decoded
    .replace(/[-_]+/g, " ")
    .trim()
    .replace(/\b\w/g, (character) => character.toUpperCase());
  return name || "Product";
}

export function generateStaticParams() {
  return productViews.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductForSlug(slug);
  const name = product?.name ?? humanizeSlug(slug);

  return createMetadata({
    title: `${name} — Compare UAE prices in AED`,
    description: productMetadataDescription(product, name),
    path: `/product/${slug}`,
  });
}

export default async function ProductPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { slug } = await params;
  const { q } = await searchParams;
  const initialProduct = getProductForSlug(slug) ?? null;
  const productName = initialProduct?.name ?? humanizeSlug(slug);

  return (
    <>
      <JsonLd
        data={productBreadcrumbSchema({
          productName,
          slug,
          category: initialProduct?.category,
        })}
      />
      <ProductLiveShell
        key={slug}
        slug={slug}
        initialProduct={initialProduct}
        initialQuery={q}
      />
    </>
  );
}
