"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, Check, ChevronDown, Heart, Menu, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import { PricelyLogo } from "@/components/pricely-logo";
import { useWishlist } from "@/components/wishlist-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

const regions = [
  { code: "AE", name: "United Arab Emirates", currency: "AED", active: true },
  { code: "SA", name: "Saudi Arabia", currency: "SAR", active: false },
  { code: "IN", name: "India", currency: "INR", active: false },
  { code: "GB", name: "United Kingdom", currency: "GBP", active: false },
];

export function SiteHeader() {
  const { count } = useWishlist();
  const pathname = usePathname();
  const router = useRouter();

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <PricelyLogo />
          <nav className="hidden items-center gap-1 md:flex">
            <Link
              href="/search"
              className={cn(
                "rounded-md px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-mist hover:text-navy",
                pathname === "/search" && "text-navy",
              )}
            >
              Compare prices
            </Link>
            <Link
              href="/guides"
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-mist hover:text-navy",
                pathname.startsWith("/guides") && "text-navy",
              )}
            >
              <BookOpen className="size-4" />
              <span className="lg:hidden xl:inline">Shopping </span>Guides
            </Link>
            <Link
              href="/trust-check"
              className={cn(
                "flex items-center gap-1.5 rounded-md px-2.5 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-mist hover:text-navy",
                pathname.startsWith("/trust-check") && "text-navy",
              )}
            >
              <ShieldCheck className="size-4" />
              Trust Check
            </Link>
          </nav>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="h-9 gap-2 rounded-full border-line bg-white px-2.5 text-sm font-medium text-navy shadow-none hover:bg-mist sm:px-3"
              >
                <span className="grid size-5 place-items-center rounded-full bg-navy text-[9px] font-bold tracking-wide text-white">
                  AE
                </span>
                <span className="hidden sm:inline">UAE · AED</span>
                <span className="sm:hidden">AED</span>
                <ChevronDown className="size-3.5 text-slate-500" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Region &amp; currency
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {regions.map((region) => (
                <DropdownMenuItem
                  key={region.code}
                  onSelect={() => {
                    if (region.active) {
                      toast.success("You're shopping the UAE catalogue.");
                    } else {
                      toast.info(`${region.name} is coming soon. We're launching in the UAE first.`);
                    }
                  }}
                  className="flex items-center justify-between gap-3 py-2.5"
                >
                  <span className="flex items-center gap-2.5">
                    <span className="grid size-6 place-items-center rounded-full bg-mist text-[10px] font-bold text-navy-muted ring-1 ring-line">
                      {region.code}
                    </span>
                    <span className="flex flex-col">
                      <span className="text-sm font-medium text-navy">{region.name}</span>
                      <span className="text-xs text-slate-500">{region.currency}</span>
                    </span>
                  </span>
                  {region.active ? (
                    <span className="flex items-center gap-1 text-xs font-semibold text-electric">
                      <Check className="size-3.5" /> Active
                    </span>
                  ) : (
                    <Badge
                      variant="outline"
                      className="border-line bg-mist text-[10px] font-medium text-slate-500"
                    >
                      Coming soon
                    </Badge>
                  )}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <p className="px-2 py-2 text-xs leading-relaxed text-slate-500">
                Prices and offers are shown in the selected regional currency. Only UAE
                sample data is available in this prototype.
              </p>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            asChild
            variant="ghost"
            className="relative h-9 gap-2 rounded-full px-2.5 text-sm font-medium text-slate-600 hover:bg-mist hover:text-navy sm:px-3"
          >
            <Link href="/wishlist" aria-label={`Wishlist, ${count} saved`}>
              <Heart className={cn("size-[18px]", count > 0 && "fill-electric text-electric")} />
              <span className="hidden sm:inline">Wishlist</span>
              <span
                className={cn(
                  "grid min-w-5 place-items-center rounded-full px-1.5 py-0.5 text-[11px] font-semibold tabular-nums",
                  count > 0 ? "bg-electric text-white" : "bg-mist text-slate-500",
                )}
              >
                {count}
              </span>
            </Link>
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label="Open menu"
                className="size-9 rounded-full text-slate-600 hover:bg-mist hover:text-navy md:hidden"
              >
                <Menu className="size-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56 md:hidden">
              <DropdownMenuLabel className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Browse Pricely
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => router.push("/search")}
                className="cursor-pointer py-2"
              >
                Compare prices
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => router.push("/guides")}
                className="cursor-pointer py-2"
              >
                Shopping Guides
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => router.push("/trust-check")}
                className="cursor-pointer gap-2 py-2"
              >
                <ShieldCheck className="size-4 text-electric" />
                Trust Check
              </DropdownMenuItem>
              <DropdownMenuItem
                onSelect={() => router.push("/wishlist")}
                className="cursor-pointer py-2"
              >
                Wishlist
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
