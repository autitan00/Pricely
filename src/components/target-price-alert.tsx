"use client";

import { useEffect, useState } from "react";
import { BellRing, Info, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useWishlist } from "@/components/wishlist-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatAED } from "@/lib/mock-data";
import { cn } from "@/lib/utils";

export function TargetPriceAlert({
  slug,
  name,
  currentPrice,
  variant = "card",
}: {
  slug: string;
  name: string;
  currentPrice: number;
  variant?: "card" | "compact";
}) {
  const { ready, targets, has, setTarget } = useWishlist();
  const saved = targets[slug];
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!ready) return;
    setValue(saved ? String(saved.targetAed) : "");
    setError(null);
  }, [ready, saved?.targetAed, slug]);

  const handleSave = () => {
    const cleaned = value.replace(/,/g, "").trim();
    const parsed = Number(cleaned);
    if (!cleaned || !Number.isFinite(parsed) || parsed <= 0) {
      setError("Enter a target price above AED 0.");
      return;
    }
    if (parsed > 10_000_000) {
      setError("That target looks too high. Enter a price under AED 10,000,000.");
      return;
    }

    const rounded = Math.round(parsed);
    const wasSaved = has(slug);
    setTarget(slug, rounded, { addToWishlist: true });
    setError(null);
    toast.success("Target price saved", {
      description: `${formatAED(rounded)} for ${name} — stored on this device${wasSaved ? "" : " and added to your wishlist"}. Alerts will activate once accounts are connected.`,
    });
  };

  const handleRemove = () => {
    setTarget(slug, null);
    setError(null);
    toast("Target price alert removed", { description: name });
  };

  const targetIsMet = saved ? saved.targetAed >= currentPrice : false;
  const gap = saved ? currentPrice - saved.targetAed : 0;

  return (
    <section
      aria-label={`Target price alert for ${name}`}
      className={cn(
        "flex min-w-0 flex-col rounded-2xl border border-line bg-white",
        variant === "compact" ? "p-3.5" : "p-4 sm:p-5",
      )}
    >
      <div className="flex items-start gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-electric-soft text-electric">
          <BellRing className="size-4" />
        </span>
        <div className="min-w-0">
          <label
            htmlFor={`target-price-${slug}`}
            className="block text-sm font-semibold leading-snug text-navy"
          >
            Target Price Alert (AED)
          </label>
          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
            Current lowest total:{" "}
            <span className="font-semibold tabular-nums text-navy">
              {formatAED(currentPrice)}
            </span>{" "}
            incl. shipping
          </p>
        </div>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-slate-400">
            AED
          </span>
          <Input
            id={`target-price-${slug}`}
            type="number"
            inputMode="decimal"
            min={1}
            step={1}
            value={value}
            disabled={!ready}
            onChange={(event) => {
              setValue(event.target.value);
              setError(null);
            }}
            placeholder={String(Math.max(1, Math.round(currentPrice * 0.95)))}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `target-error-${slug}` : undefined}
            className="h-10 border-line bg-white pl-11 pr-3 text-sm tabular-nums text-navy shadow-none placeholder:text-slate-400 focus-visible:border-electric"
          />
        </div>
        <div className="flex shrink-0 gap-2">
          <Button
            type="button"
            onClick={handleSave}
            disabled={!ready}
            className="h-10 flex-1 gap-1.5 rounded-lg bg-electric px-4 text-xs font-semibold text-white hover:bg-electric-dark sm:flex-none"
          >
            {saved ? "Update target" : "Save target"}
          </Button>
          {saved ? (
            <Button
              type="button"
              variant="outline"
              onClick={handleRemove}
              aria-label={`Remove target price alert for ${name}`}
              className="h-10 w-10 rounded-lg border-line bg-white p-0 text-slate-500 shadow-none hover:bg-mist hover:text-red-600"
            >
              <Trash2 className="size-3.5" />
            </Button>
          ) : null}
        </div>
      </div>

      {error ? (
        <p
          id={`target-error-${slug}`}
          className="mt-1.5 text-[11px] font-medium text-red-600"
        >
          {error}
        </p>
      ) : null}

      {saved ? (
        <p className="mt-2.5 rounded-lg border border-line bg-mist/60 px-3 py-2 text-[11px] leading-relaxed text-slate-600">
          <span className="font-semibold text-navy">Target saved:</span>{" "}
          {formatAED(saved.targetAed)}.{" "}
          {targetIsMet
            ? `Today's lowest total is already at or below your target — no drop is needed for it to qualify once alerts are live.`
            : `That is ${formatAED(Math.max(0, gap))}${
                gap > 0
                  ? ` (${((gap / currentPrice) * 100).toFixed(1)}%)`
                  : ""
              } below today's lowest total.`}
        </p>
      ) : null}

      <p className="mt-2.5 flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-500">
        <Info className="mt-0.5 size-3 shrink-0 text-slate-400" />
        <span>
          <span className="font-semibold text-slate-600">Prototype note:</span> automatic
          email and push alerts are not connected yet. Your target is stored in this browser
          and will activate once user accounts are connected.
        </span>
      </p>
    </section>
  );
}
