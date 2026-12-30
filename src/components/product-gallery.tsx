"use client";

import { useState } from "react";

import { ProductVisual } from "@/components/product-visual";
import { cn } from "@/lib/utils";
import type { ProductIcon } from "@/types/pricely";

/**
 * Detail-page gallery: one sharp main photo plus a thumbnail strip that only
 * appears when more than one distinct, validated photo exists. All images are
 * real SerpApi/merchant URLs; the thumbnail strip never reorganises or crops the
 * main shot.
 */
export function ProductGallery({
  icon,
  images,
  name,
}: {
  icon: ProductIcon;
  images: string[];
  name: string;
}) {
  const valid = Array.from(new Set(images.filter((url) => Boolean(url)))).slice(0, 6);
  const [active, setActive] = useState(0);
  const current = valid[active] ?? valid[0];

  return (
    <div className="min-w-0">
      <ProductVisual
        icon={icon}
        imageUrl={current}
        alt={name}
        fallbackText={name}
        priority
        className="aspect-square w-full"
        imageClassName="p-6 sm:p-8"
        iconClassName="size-20"
      />

      {valid.length > 1 ? (
        <div
          className="mt-3 grid grid-cols-5 gap-2"
          role="group"
          aria-label={`${name} photos`}
        >
          {valid.map((url, index) => (
            <button
              key={url}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show photo ${index + 1} of ${valid.length}`}
              aria-pressed={index === active}
              className={cn(
                "rounded-md outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-electric/60",
                index === active
                  ? "ring-2 ring-electric-dark ring-offset-2"
                  : "opacity-80 hover:opacity-100",
              )}
            >
              <ProductVisual
                icon={icon}
                imageUrl={url}
                className="aspect-square w-full border-line"
                imageClassName="p-1.5"
                iconClassName="size-5"
              />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
