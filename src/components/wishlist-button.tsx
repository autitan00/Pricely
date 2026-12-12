"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";

import { useWishlist } from "@/components/wishlist-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function WishlistButton({
  slug,
  name,
  variant = "full",
  className,
}: {
  slug: string;
  name: string;
  variant?: "full" | "icon";
  className?: string;
}) {
  const { has, toggle } = useWishlist();
  const saved = has(slug);

  const handleClick = () => {
    toggle(slug);
    if (saved) {
      toast("Removed from wishlist", { description: name });
    } else {
      toast.success("Saved to wishlist", { description: name });
    }
  };

  if (variant === "icon") {
    return (
      <button
        type="button"
        onClick={handleClick}
        aria-label={saved ? `Remove ${name} from wishlist` : `Save ${name} to wishlist`}
        aria-pressed={saved}
        className={cn(
          "grid size-9 place-items-center rounded-full border border-line bg-white/90 text-slate-500 shadow-sm backdrop-blur transition-colors hover:border-electric/30 hover:text-electric",
          saved && "border-electric/30 text-electric",
          className,
        )}
      >
        <Heart className={cn("size-4", saved && "fill-electric")} />
      </button>
    );
  }

  return (
    <Button
      type="button"
      onClick={handleClick}
      variant="outline"
      className={cn(
        "h-10 gap-2 rounded-lg border-line bg-white px-4 text-sm font-medium text-navy shadow-none hover:bg-mist",
        saved && "border-electric/30 bg-electric-soft text-electric hover:bg-electric-soft",
        className,
      )}
      aria-pressed={saved}
    >
      <Heart className={cn("size-4", saved && "fill-electric text-electric")} />
      {saved ? "Saved to Wishlist" : "Save to Wishlist"}
    </Button>
  );
}
