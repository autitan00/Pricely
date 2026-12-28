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

export function ProductVisual({
  icon,
  label,
  imageUrl,
  className,
  iconClassName,
  imageClassName,
}: {
  icon: ProductIcon;
  label?: string;
  imageUrl?: string;
  className?: string;
  iconClassName?: string;
  imageClassName?: string;
}) {
  const Icon = icons[icon];
  const hasImage = Boolean(imageUrl);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center overflow-hidden rounded-md",
        hasImage ? "border border-line bg-white" : "border border-line bg-mist",
        className,
      )}
    >
      {hasImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={imageUrl}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className={cn(
            "relative z-10 h-full w-full object-contain p-4 sm:p-5",
            imageClassName,
          )}
        />
      ) : (
        <Icon
          className={cn("relative size-12 text-navy/55", iconClassName)}
          strokeWidth={1.25}
        />
      )}
      {label ? (
        <span className="absolute bottom-2 right-2 z-20 rounded-sm border border-line bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
          {label}
        </span>
      ) : null}
    </div>
  );
}
