import Link from "next/link";
import { Info, ShieldCheck } from "lucide-react";

import { PricelyLogo } from "@/components/pricely-logo";
import { Badge } from "@/components/ui/badge";
import { categories } from "@/lib/mock-data";

export function PrototypeBanner() {
  return (
    <div className="border-y border-blue-100 bg-electric-soft">
      <div className="mx-auto flex w-full max-w-6xl items-start gap-3 px-4 py-3 sm:items-center sm:px-6">
        <Info className="mt-0.5 size-4 shrink-0 text-electric sm:mt-0" />
        <p className="text-xs leading-relaxed text-navy-muted sm:text-sm">
          <span className="font-semibold text-navy">Prototype Preview:</span> Sample
          prices, seller scores and trends are demonstration data. Live UAE results are
          clearly labelled, and final prices are confirmed on the retailer&apos;s site.
        </p>
      </div>
    </div>
  );
}

export function SiteFooter() {
  return (
    <footer className="bg-navy text-slate-300">
      <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1fr_1.6fr]">
          <div>
            <PricelyLogo tone="light" />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-400">
              Find better prices. Shop with confidence. A worldwide smart price comparison
              and seller-trust platform, launching first in the UAE.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white">
                UAE · AED
              </span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-400">
                KSA · Soon
              </span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-400">
                India · Soon
              </span>
              <span className="rounded-full border border-white/10 px-2.5 py-1 text-[11px] text-slate-400">
                UK · Soon
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Explore</h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link href="/search" className="transition-colors hover:text-white">
                  All comparisons
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.name}>
                  <Link
                    href={`/search?category=${encodeURIComponent(category.name)}`}
                    className="transition-colors hover:text-white"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/guides" className="transition-colors hover:text-white">
                  Shopping Guides
                </Link>
              </li>
              <li>
                <Link href="/trust-check" className="transition-colors hover:text-white">
                  Trust Check
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="transition-colors hover:text-white">
                  My wishlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white">Regions</h3>
            <ul className="mt-4 space-y-3 text-sm">
              <li className="flex items-center justify-between gap-3">
                <span className="text-white">UAE · AED</span>
                <Badge className="border-0 bg-electric/20 text-[10px] font-semibold text-blue-300">
                  Live
                </Badge>
              </li>
              {[
                ["Saudi Arabia", "SAR"],
                ["India", "INR"],
                ["United Kingdom", "GBP"],
              ].map(([name, currency]) => (
                <li key={name} className="flex items-center justify-between gap-3">
                  <span className="text-slate-400">
                    {name} · {currency}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide text-slate-500">
                    Soon
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="size-4 text-blue-300" />
              Affiliate disclosure
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Pricely is reader-supported. We may earn a commission when you buy through
              links on this site, at no extra cost to you.
            </p>
            <p className="mt-3 rounded-lg border border-white/10 bg-white/5 p-3 text-xs leading-relaxed text-slate-300">
              Rankings are determined strictly by{" "}
              <span className="font-semibold text-white">total landed cost</span> and are
              never influenced by retailer payments or partnerships. Every offer labels its
              warranty type and store category — marketplaces, authorised retailers and
              independent shops — so cheap listings are easy to weigh against official
              stock.
            </p>
          </div>
        </div>

        <div className="mt-10 border-t border-white/10 pt-6">
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-slate-300">
            <Link href="/about" className="transition-colors hover:text-white">
              About Pricely
            </Link>
            <Link href="/trust-check" className="transition-colors hover:text-white">
              Trust Check
            </Link>
            <Link href="/report" className="transition-colors hover:text-white">
              Report an issue
            </Link>
            <Link
              href="/affiliate-disclosure"
              className="transition-colors hover:text-white"
            >
              Affiliate disclosure
            </Link>
            <Link href="/privacy" className="transition-colors hover:text-white">
              Privacy &amp; local storage
            </Link>
            <Link href="/terms" className="transition-colors hover:text-white">
              Terms &amp; price disclaimer
            </Link>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <p className="max-w-3xl leading-relaxed">
            <span className="font-medium text-slate-400">Photography:</span>{" "}
            <Link
              href="/images/CREDITS.md"
              className="underline decoration-white/20 underline-offset-2 transition-colors hover:text-slate-300"
            >
              Wikimedia Commons contributors
            </Link>{" "}
            — メイド理世, Thomas Amberg, www.digitalpush.net, Hajoon0102, Green-Curtain,
            Kyu3a, Mr.ちゅらさん, Meanwell Packaging, Shixart1985, Hannerdy, Raimond
            Spekking, Wide Awake! (CC BY / CC BY-SA). CC0 and public-domain photos also
            used.
          </p>
          <span className="shrink-0">Photos are illustrative, not the exact retailer listing.</span>
        </div>

        <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Pricely. A front-end prototype for demonstration purposes.</p>
          <p>Prototype · Live prices when connected, sample data otherwise</p>
        </div>
      </div>
    </footer>
  );
}
