import type { Store } from "@/types/pricely";
import { cn } from "@/lib/utils";

const wordmarks: Record<string, string> = {
  amazon: "Amazon.ae",
  noon: "Noon",
  sharaf: "Sharaf DG",
  jumbo: "Jumbo",
  emax: "Emax",
  carrefour: "Carrefour",
  apple: "Apple",
  ecity: "Ecity",
  alfalak: "Al Falak",
  gulftech: "Gulf Tech",
  dubaitech: "Dubai Tech",
};

export function storeWordmark(store: Store): string {
  return wordmarks[store.id] ?? store.name;
}

export function StoreLogo({
  store,
  className,
}: {
  store: Store;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-lg text-sm font-bold tracking-tight shadow-sm ring-1 ring-black/5",
        className,
      )}
      style={{ backgroundColor: store.color, color: store.text }}
      aria-hidden="true"
    >
      {store.short}
    </span>
  );
}

/** Typographic retailer wordmark pill — no image logos, just clean type. */
export function StoreWordmark({
  store,
  className,
  dotClassName,
}: {
  store: Store;
  className?: string;
  dotClassName?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-semibold text-navy shadow-[0_1px_2px_rgba(15,23,42,0.04)]",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn("size-1.5 rounded-full", dotClassName)}
        style={{ backgroundColor: store.color }}
      />
      {storeWordmark(store)}
    </span>
  );
}
