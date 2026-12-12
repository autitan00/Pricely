"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CornerDownLeft, Search, TrendingUp, X } from "lucide-react";

import { ProductGlyph } from "@/components/product-visual";
import {
  formatAED,
  lowestTotal,
  searchProductViews,
  trendingProducts,
} from "@/lib/mock-data";
import { cn } from "@/lib/utils";

type SearchBarProps = {
  size?: "default" | "lg";
  defaultValue?: string;
  placeholder?: string;
  autoFocus?: boolean;
  className?: string;
};

export function SearchBar({
  size = "default",
  defaultValue = "",
  placeholder = "Search products, brands or models…",
  autoFocus = false,
  className,
}: SearchBarProps) {
  const router = useRouter();
  const [query, setQuery] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    if (!query.trim()) return trendingProducts.slice(0, 4);
    return searchProductViews(query).slice(0, 6);
  }, [query]);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const goToProduct = (slug: string) => {
    setOpen(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
    router.push(`/product/${slug}`);
  };

  const submit = () => {
    const trimmed = query.trim();
    if (activeIndex >= 0 && results[activeIndex]) {
      goToProduct(results[activeIndex].slug);
      return;
    }
    if (!trimmed) {
      inputRef.current?.focus();
      setOpen(true);
      return;
    }
    if (results.length > 0) {
      goToProduct(results[0].slug);
      return;
    }
    setOpen(false);
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
  };

  const isLarge = size === "lg";

  return (
    <div ref={wrapperRef} className={cn("relative w-full", className)}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        role="search"
      >
        <div
          className={cn(
            "flex items-center gap-2 rounded-xl border bg-white transition-shadow",
            isLarge
              ? "h-14 gap-3 rounded-2xl border-white/20 px-4 shadow-[0_18px_50px_-12px_rgba(2,6,23,0.45)] sm:px-5"
              : "h-11 border-line px-3 focus-within:border-electric/40 focus-within:ring-4 focus-within:ring-electric/10",
          )}
        >
          <Search
            className={cn(
              "shrink-0 text-slate-400",
              isLarge ? "size-5 text-electric" : "size-4",
            )}
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            autoFocus={autoFocus}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setOpen(true);
                setActiveIndex((index) => Math.min(index + 1, results.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                setActiveIndex((index) => Math.max(index - 1, -1));
              } else if (event.key === "Escape") {
                setOpen(false);
                setActiveIndex(-1);
              }
            }}
            placeholder={placeholder}
            aria-label="Search products"
            className={cn(
              "min-w-0 flex-1 bg-transparent text-navy outline-none placeholder:text-slate-400 [&::-webkit-search-cancel-button]:hidden",
              isLarge ? "text-base" : "text-sm",
            )}
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setActiveIndex(-1);
                inputRef.current?.focus();
                setOpen(true);
              }}
              aria-label="Clear search"
              className="grid size-6 shrink-0 place-items-center rounded-full text-slate-400 transition-colors hover:bg-mist hover:text-navy"
            >
              <X className="size-4" />
            </button>
          ) : null}
          <button
            type="submit"
            className={cn(
              "shrink-0 rounded-lg bg-electric font-semibold text-white transition-colors hover:bg-electric-dark",
              isLarge
                ? "hidden h-10 items-center gap-1.5 px-5 text-sm sm:inline-flex"
                : "hidden h-8 items-center px-3 text-xs sm:inline-flex",
            )}
          >
            Compare
            <ArrowRight className="size-3.5" />
          </button>
        </div>
      </form>

      {open ? (
        <div
          className={cn(
            "absolute left-0 right-0 z-50 mt-2 overflow-hidden rounded-xl border border-line bg-white shadow-xl shadow-navy/10",
            isLarge ? "top-full" : "top-full",
          )}
        >
          <div className="flex items-center justify-between px-4 pb-1 pt-3">
            <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              {query.trim() ? (
                <>
                  <Search className="size-3" /> Matching products
                </>
              ) : (
                <>
                  <TrendingUp className="size-3" /> Trending in the UAE
                </>
              )}
            </p>
            <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">
              Sample data
            </span>
          </div>

          {results.length > 0 ? (
            <ul className="max-h-[320px] overflow-y-auto p-2">
              {results.map((product, index) => (
                <li key={product.slug}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => goToProduct(product.slug)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors",
                      activeIndex === index ? "bg-mist" : "hover:bg-mist",
                    )}
                  >
                    <ProductGlyph icon={product.icon} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-navy">
                        {product.name}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {product.category} · {product.offers.length} stores · from{" "}
                        {formatAED(lowestTotal(product))}
                      </span>
                    </span>
                    <ArrowRight
                      className={cn(
                        "size-4 shrink-0 text-slate-300",
                        activeIndex === index && "text-electric",
                      )}
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="px-4 pb-4 pt-2">
              <p className="text-sm font-medium text-navy">No exact match for “{query}”</p>
              <p className="mt-1 text-xs text-slate-500">
                Try a model name like “iPhone 16”, “Galaxy S25” or “MacBook Air”.
              </p>
              <Link
                href={`/search?q=${encodeURIComponent(query)}`}
                onClick={() => setOpen(false)}
                className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-electric hover:text-electric-dark"
              >
                Browse all comparisons <ArrowRight className="size-3" />
              </Link>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 border-t border-line bg-mist/60 px-4 py-2">
            <span className="hidden items-center gap-1 text-[11px] text-slate-500 sm:flex">
              <CornerDownLeft className="size-3" />
              Enter to compare the best match
            </span>
            <Link
              href={query.trim() ? `/search?q=${encodeURIComponent(query)}` : "/search"}
              onClick={() => setOpen(false)}
              className="ml-auto inline-flex items-center gap-1 text-[11px] font-semibold text-electric hover:text-electric-dark"
            >
              View all results <ArrowRight className="size-3" />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
