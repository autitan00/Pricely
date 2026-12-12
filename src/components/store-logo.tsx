import { stores, type StoreKey } from "@/lib/data";
import { cn } from "@/lib/utils";

export function StoreLogo({
  storeKey,
  className,
}: {
  storeKey: StoreKey;
  className?: string;
}) {
  const store = stores[storeKey];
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
