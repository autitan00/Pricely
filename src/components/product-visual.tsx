import { Headphones, Laptop, Smartphone, Watch } from "lucide-react";

import { cn } from "@/lib/utils";
import type { ProductIcon } from "@/types/pricely";

const icons = {
  smartphone: Smartphone,
  laptop: Laptop,
  headphones: Headphones,
  watch: Watch,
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
        "grid shrink-0 place-items-center rounded-xl bg-gradient-to-br from-slate-50 via-white to-blue-50 ring-1 ring-line/80",
        className,
      )}
    >
      <Icon className={cn("size-5 text-navy/70", iconClassName)} strokeWidth={1.6} />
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
        "relative flex items-center justify-center overflow-hidden rounded-xl",
        hasImage
          ? "border border-line/80 bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_1px_2px_rgba(15,23,42,0.05)]"
          : "bg-gradient-to-br from-slate-50 via-white to-blue-50 ring-1 ring-line/80",
        className,
      )}
    >
      {hasImage ? null : (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_30%_15%,rgba(37,99,235,0.12),transparent_55%)]"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(to_right,rgba(15,23,42,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(15,23,42,0.06)_1px,transparent_1px)] [background-size:28px_28px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]"
          />
        </>
      )}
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
          className={cn("relative size-14 text-navy/80", iconClassName)}
          strokeWidth={1.25}
        />
      )}
      {label ? (
        <span className="absolute bottom-2.5 right-3 z-20 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400 ring-1 ring-line/70">
          {label}
        </span>
      ) : null}
    </div>
  );
}
