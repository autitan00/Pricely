import { Database, Radio, RefreshCw } from "lucide-react";

import { freshnessHeadline } from "@/lib/mock-data";
import { cn } from "@/lib/utils";
import type { ComparisonMeta } from "@/types/pricely";

export function LiveStatusBadge({
  meta,
  className,
}: {
  meta: ComparisonMeta;
  className?: string;
}) {
  if (meta.refreshing) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-[10px] font-semibold text-blue-700",
          className,
        )}
      >
        <RefreshCw className="size-3 animate-spin" />
        Checking live UAE prices…
      </span>
    );
  }

  if (meta.isFallback) {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-line bg-white px-2.5 py-0.5 text-[10px] font-medium text-slate-500",
          className,
        )}
      >
        <span className="size-1.5 rounded-full bg-slate-400" />
        Sample data · UAE
      </span>
    );
  }

  const isLive = meta.source === "live";
  const Icon = isLive ? Radio : Database;

  return (
    <span
      suppressHydrationWarning
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold",
        isLive
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-blue-100 bg-electric-soft text-electric",
        className,
      )}
    >
      <Icon className="size-3" />
      {freshnessHeadline(meta.source, meta.fetchedAt)}
    </span>
  );
}
