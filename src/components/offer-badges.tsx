import { BadgeCheck, Globe2, ShieldCheck, Store, Wrench } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import type { Condition, StoreType, WarrantyType } from "@/types/pricely";
import { cn } from "@/lib/utils";

export function ConditionBadge({ condition }: { condition: Condition }) {
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 rounded-full border px-2 py-0 text-[10px] font-semibold",
        condition === "New"
          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
          : "border-amber-200 bg-amber-50 text-amber-700",
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          condition === "New" ? "bg-emerald-500" : "bg-amber-500",
        )}
      />
      {condition}
    </Badge>
  );
}

const warrantyStyles: Record<
  WarrantyType,
  { className: string; Icon: typeof ShieldCheck }
> = {
  "UAE Official Warranty": {
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
    Icon: ShieldCheck,
  },
  "Seller Warranty": {
    className: "border-amber-200 bg-amber-50 text-amber-700",
    Icon: Wrench,
  },
  International: {
    className: "border-slate-200 bg-slate-50 text-slate-600",
    Icon: Globe2,
  },
  "Check Retailer": {
    className: "border-sky-200 bg-sky-50 text-sky-700",
    Icon: Globe2,
  },
};

export function WarrantyBadge({
  warranty,
  compact = false,
  className,
}: {
  warranty: WarrantyType;
  compact?: boolean;
  className?: string;
}) {
  const { className: tone, Icon } = warrantyStyles[warranty];
  return (
    <Badge
      variant="outline"
      title={warranty}
      className={cn("gap-1 rounded-full px-2 py-0 text-[10px] font-semibold", tone, className)}
    >
      <Icon className="size-3" />
      {compact
        ? warranty === "UAE Official Warranty"
          ? "UAE Warranty"
          : warranty === "Check Retailer"
            ? "Check warranty"
            : warranty
        : warranty === "Check Retailer"
          ? "Warranty: Check Retailer"
          : warranty}
    </Badge>
  );
}

const storeTypeStyles: Record<StoreType, string> = {
  Marketplace: "border-slate-200 bg-slate-50 text-slate-600",
  "Authorized Retailer": "border-blue-200 bg-blue-50 text-blue-700",
  "Independent Store": "border-violet-200 bg-violet-50 text-violet-700",
};

export function StoreTypeBadge({
  storeType,
  className,
}: {
  storeType: StoreType;
  className?: string;
}) {
  const Icon =
    storeType === "Authorized Retailer"
      ? BadgeCheck
      : storeType === "Independent Store"
        ? Store
        : Globe2;
  return (
    <Badge
      variant="outline"
      className={cn(
        "gap-1 rounded-full border px-2 py-0 text-[10px] font-medium",
        storeTypeStyles[storeType],
        className,
      )}
    >
      <Icon className="size-3" />
      {storeType}
    </Badge>
  );
}
