"use client";

import { useEffect, useState } from "react";
import {
  Baby,
  BookOpen,
  Dumbbell,
  Headphones,
  Home,
  Laptop,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Watch,
} from "lucide-react";

import { cn } from "@/lib/utils";
import type { ProductIcon } from "@/types/pricely";

const icons = {
  smartphone: Smartphone,
  laptop: Laptop,
  headphones: Headphones,
  watch: Watch,
  beauty: Sparkles,
  fashion: Shirt,
  home: Home,
  baby: Baby,
  sports: Dumbbell,
  book: BookOpen,
  grocery: ShoppingBasket,
} as const;

export function ProductGlyph({
  icon,
  className,
  iconClassName,
}: {
  icon: ProductIcon;
  className?: string;
  iconClassName?: string;
}) {
  const Icon = icons[icon];
  return (
    <span
      className={cn(
        "grid shrink-0 place-items-center rounded-md border border-line bg-mist",
        className,
      )}
    >
      <Icon className={cn("size-5 text-navy/60", iconClassName)} strokeWidth={1.6} />
    </span>
  );
}

/**
 * Clean retail image stage.
 *
 * The photo sits on a pure white surface with `object-contain` so nothing is
 * ever cropped or upscaled oddly. A neutral shimmer covers the loading gap, and
 * a fixed-size failure shows a quiet editorial frame (line icon + product name)
 * instead of a broken-image icon or a stretched SVG.
 */
export function ProductVisual({
  icon,
  imageUrl,
  alt = "",
  fallbackText,
  className,
  iconClassName,
  imageClassName,
  priority = false,
}: {
  icon: ProductIcon;
  imageUrl?: string;
  alt?: string;
  fallbackText?: string;
  className?: string;
  iconClassName?: string;
  imageClassName?: string;
  /** Use only for the above-the-fold hero/LCP image. */
  priority?: boolean;
}) {
  const Icon = icons[icon];
  const [status, setStatus] = useState<"loading" | "loaded" | "error">(
    imageUrl ? "loading" : "error",
  );

  useEffect(() => {
    setStatus(imageUrl ? "loading" : "error");
  }, [imageUrl]);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-lg border border-line bg-white",
        className,
      )}
    >
      {imageUrl && status !== "error" ? (
        <>
          {status === "loading" ? (
            <span
              aria-hidden
              className="absolute inset-0 animate-pulse bg-slate-100/80"
            />
          ) : null}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={imageUrl}
            alt={alt}
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setStatus("loaded")}
            onError={() => setStatus("error")}
            className={cn(
              "relative z-10 h-full w-full object-contain p-4 transition-opacity duration-300 sm:p-6",
              status === "loaded" ? "opacity-100" : "opacity-0",
              imageClassName,
            )}
          />
        </>
      ) : (
        <span className="relative z-10 flex max-w-full flex-col items-center justify-center gap-2 px-3 text-center">
          <Icon
            className={cn("size-10 text-slate-400", iconClassName)}
            strokeWidth={1.25}
            aria-hidden
          />
          {fallbackText ? (
            <span className="line-clamp-2 text-[11px] font-medium leading-snug text-slate-500">
              {fallbackText}
            </span>
          ) : null}
        </span>
      )}
    </div>
  );
}
