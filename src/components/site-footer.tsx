import Link from "next/link";
import { Info } from "lucide-react";

import { PricelyLogo } from "@/components/pricely-logo";
import { hasAmazonAssociateTag } from "@/lib/affiliates/wrapLink";
import { categories } from "@/lib/mock-data";

export function PrototypeBanner() {
  return (
    <div className="border-t border-line bg-mist">
      <div className="mx-auto flex w-full max-w-6xl items-start gap-2 px-4 py-3 sm:items-center sm:px-6">
        <Info className="mt-0.5 size-3.5 shrink-0 text-slate-400 sm:mt-0" />
        <p className="text-xs leading-relaxed text-slate-500">
          <span className="font-medium text-navy">Sample data notice:</span> unlabelled
          prices and seller scores are demonstration data. Live UAE results are labelled,
          and final prices are confirmed on the retailer&apos;s site.
        </p>
      </div>
    </div>
  );
}

export function SiteFooter() {
  const showAmazonDisclosure = hasAmazonAssociateTag();

  return (
    <footer className="border-t border-line bg-white text-slate-600">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-[1.5fr_1fr_1fr_1.5fr]">
          <div>
            <PricelyLogo />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-slate-500">
              Price comparison and seller checks for electronics in the UAE. Every total
              includes shipping.
            </p>
            <p className="mt-4 text-[11px] font-medium uppercase tracking-wide text-slate-500">
              UAE · AED
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">Explore</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/search" className="hover:text-navy">
                  All comparisons
                </Link>
              </li>
              {categories.map((category) => (
                <li key={category.name}>
                  <Link
                    href={`/search?category=${encodeURIComponent(category.name)}`}
                    className="hover:text-navy"
                  >
                    {category.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/guides" className="hover:text-navy">
                  Shopping guides
                </Link>
              </li>
              <li>
                <Link href="/trust-check" className="hover:text-navy">
                  Trust check
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-navy">
                  Wishlist
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">Regions</h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li className="flex items-center justify-between gap-3 text-navy">
                <span>UAE · AED</span>
                <span className="text-[10px] font-medium uppercase tracking-wide text-emerald-700">
                  Live
                </span>
              </li>
              {[
                ["Saudi Arabia", "SAR"],
                ["India", "INR"],
                ["United Kingdom", "GBP"],
              ].map(([name, currency]) => (
                <li key={name} className="flex items-center justify-between gap-3 text-slate-500">
                  <span>
                    {name} · {currency}
                  </span>
                  <span className="text-[10px] uppercase tracking-wide text-slate-400">
                    Soon
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-navy">
              Affiliate disclosure
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Pricely is reader-supported. We may earn a commission when you buy through
              links on this site, at no extra cost to you.
            </p>
            {showAmazonDisclosure ? (
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                As an Amazon Associate I earn from qualifying purchases.
              </p>
            ) : null}
            <p className="mt-3 border-t border-line pt-3 text-xs leading-relaxed text-slate-500">
              Rankings are determined strictly by total landed cost and are never
              influenced by retailer payments or partnerships.{" "}
              <Link
                href="/affiliate-disclosure"
                className="font-medium text-electric-dark hover:underline"
              >
                Read the full disclosure
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-5 text-xs text-slate-500">
          <Link href="/about" className="hover:text-navy">
            About Pricely
          </Link>
          <Link href="/trust-check" className="hover:text-navy">
            Trust check
          </Link>
          <Link href="/report" className="hover:text-navy">
            Report an issue
          </Link>
          <Link href="/affiliate-disclosure" className="hover:text-navy">
            Affiliate disclosure
          </Link>
          <Link href="/privacy" className="hover:text-navy">
            Privacy &amp; local storage
          </Link>
          <Link href="/terms" className="hover:text-navy">
            Terms &amp; price disclaimer
          </Link>
        </div>

        <div className="mt-5 flex flex-col gap-2 border-t border-line pt-5 text-[11px] text-slate-400 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
          <p className="max-w-3xl leading-relaxed">
            <span className="font-medium text-slate-500">Photography:</span>{" "}
            <Link
              href="/images/CREDITS.md"
              className="underline decoration-slate-300 underline-offset-2 hover:text-slate-600"
            >
              Wikimedia Commons contributors
            </Link>{" "}
            — メイド理世, Thomas Amberg, www.digitalpush.net, Hajoon0102, Green-Curtain,
            Kyu3a, Mr.ちゅらさん, Meanwell Packaging, Shixart1985, Hannerdy, Raimond
            Spekking, Wide Awake! (CC BY / CC BY-SA). CC0 and public-domain photos also
            used. Photos are illustrative, not the exact retailer listing.
          </p>
          <p className="shrink-0">© 2026 Pricely</p>
        </div>
      </div>
    </footer>
  );
}
