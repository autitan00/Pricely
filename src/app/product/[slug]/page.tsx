import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ProductComparison } from "@/components/comparison/product-comparison";
import { formatAED, getProduct, lowestTotal, products } from "@/lib/data";

export function generateStaticParams() {
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return { title: "Product not found — Pricely" };
  return {
    title: `${product.name} — Compare UAE prices | Pricely`,
    description: `Compare ${product.offers.length} UAE retailer offers for the ${product.name}, from ${formatAED(lowestTotal(product))} total landed cost.`,
  };
}

export default async function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const product = getProduct(slug);

  if (!product) notFound();

  return <ProductComparison product={product} />;
}
