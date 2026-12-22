import { createClient } from "@supabase/supabase-js";
import type { MetadataRoute } from "next";

import { guides } from "@/lib/guides";
import { productViews } from "@/lib/mock-data";
import { absoluteUrl } from "@/lib/site-config";
import { getSupabaseServerClient } from "@/lib/supabase/server";

const staticRoutes = [
  { path: "/", changeFrequency: "weekly", priority: 1 },
  { path: "/trust-check", changeFrequency: "monthly", priority: 0.9 },
  { path: "/guides", changeFrequency: "weekly", priority: 0.8 },
  { path: "/about", changeFrequency: "monthly", priority: 0.5 },
  { path: "/affiliate-disclosure", changeFrequency: "yearly", priority: 0.3 },
  { path: "/privacy", changeFrequency: "yearly", priority: 0.3 },
  { path: "/terms", changeFrequency: "yearly", priority: 0.3 },
  { path: "/report", changeFrequency: "yearly", priority: 0.3 },
] as const;

function parseDate(value: unknown): Date | undefined {
  if (typeof value !== "string") return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

async function getCachedLiveProducts(): Promise<
  { slug: string; lastModified?: Date }[]
> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return [];

  try {
    const supabase =
      getSupabaseServerClient() ??
      createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

    const { data, error } = await supabase
      .from("products")
      .select("slug, updated_at, last_fetched_at")
      .limit(500);

    if (error || !Array.isArray(data)) return [];

    const rows: { slug: string; lastModified?: Date }[] = [];
    for (const row of data as Record<string, unknown>[]) {
      if (typeof row.slug !== "string" || !row.slug.trim()) continue;
      rows.push({
        slug: row.slug.trim(),
        lastModified: parseDate(row.updated_at) ?? parseDate(row.last_fetched_at),
      });
    }
    return rows;
  } catch {
    return [];
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const entries: MetadataRoute.Sitemap = staticRoutes.map((route) => ({
    url: absoluteUrl(route.path),
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  for (const guide of guides) {
    entries.push({
      url: absoluteUrl(`/guides/${guide.slug}`),
      lastModified: now,
      changeFrequency: "monthly",
      priority: 0.7,
    });
  }

  const products = new Map<string, Date | undefined>();
  for (const product of productViews) {
    products.set(product.slug, now);
  }
  for (const liveProduct of await getCachedLiveProducts()) {
    if (!products.has(liveProduct.slug)) {
      products.set(liveProduct.slug, liveProduct.lastModified ?? now);
    }
  }

  for (const [slug, lastModified] of products) {
    entries.push({
      url: absoluteUrl(`/product/${encodeURIComponent(slug)}`),
      lastModified: lastModified ?? now,
      changeFrequency: "weekly",
      priority: 0.7,
    });
  }

  return entries;
}
