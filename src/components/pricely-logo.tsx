import Link from "next/link";
import { cn } from "@/lib/utils";

export function PricelyLogo({
  tone = "dark",
  className,
}: {
  tone?: "dark" | "light";
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Pricely home"
      className={cn("group inline-flex items-center gap-2.5", className)}
    >
      <span className="relative grid size-9 shrink-0 place-items-center overflow-hidden rounded-xl bg-electric text-white shadow-sm ring-1 ring-electric/20">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" aria-hidden="true">
          <path
            d="M5 7.5h9.2a3.3 3.3 0 0 1 0 6.6H5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M9.5 14.1V19"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <path
            d="M17.5 10.8h2.2"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span
        className={cn(
          "text-[1.35rem] font-semibold tracking-tight",
          tone === "light" ? "text-white" : "text-navy",
        )}
      >
        Pricely
        <span className="text-electric">.</span>
      </span>
    </Link>
  );
}
