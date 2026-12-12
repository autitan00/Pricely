import type { Store } from "@/types/pricely";
import { cn } from "@/lib/utils";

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
