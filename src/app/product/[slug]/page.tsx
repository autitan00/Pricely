import type { Metadata } from "next";

import { ProductLiveShell } from "@/components/product-live-shell";
import { formatAED, getProductView, lowestTotal, productViews } from "@/lib/mock-data";

export function generateStaticParams() {
  return productViews.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProductView(slug);
  if (!product) {
    return {
      title: "Compare UAE prices — Pricely",
      description:
        "Live UAE retailer offers sorted by total landed cost, with shipping included.",
    };
  }
  return {
    title: `${product.name} — Compare UAE prices | Pricely`,
    description: `Compare ${product.offers.length} UAE retailer offers for the ${product.name}, from ${formatAED(lowestTotal(product))} total landed cost.`,
  };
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
  const initialProduct = getProductView(slug) ?? null;

  return (
    <ProductLiveShell
      key={slug}
      slug={slug}
      initialProduct={initialProduct}
      initialQuery={q}
    />
  );
}
