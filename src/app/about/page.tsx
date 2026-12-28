import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ShieldCheck } from "lucide-react";

import { InfoNote, InfoPage, InfoSection } from "@/components/info-page";
import { Button } from "@/components/ui/button";
import { createMetadata } from "@/lib/seo";
import { PRICE_CACHE_TTL_HOURS } from "@/lib/price-config";

export const metadata: Metadata = createMetadata({
  title: "About Pricely — How we rank UAE electronics offers",
  description:
    "How Pricely ranks offers strictly by total landed cost, handles live UAE price feeds and seller trust, and where the prototype stops.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <InfoPage
      eyebrow="About Pricely"
      title="Price confidence, without paid placement"
      intro="Pricely is a UAE-first price comparison and seller-trust tool for electronics. We do one job carefully: show you the total landed cost of every offer, then give you the context to judge the seller and warranty."
    >
      <InfoSection title="How offers are ranked">
        <p>
          In-stock offers are ordered strictly by{" "}
          <span className="font-semibold text-navy">total landed cost</span> — the base
          price plus shipping. A cheaper delivered total always ranks above a more expensive
          one. Out-of-stock offers always appear last, regardless of price.
        </p>
        <p>
          Seller scores, warranty badges and store type are shown for context only. They
          never change the price order, and no retailer can pay for a higher position.
          You can narrow the list to authorised and major stores, or include independent
          shops to see the full range.
        </p>
        <ul className="space-y-2 rounded-md border border-line bg-mist/50 p-4 text-xs text-slate-600">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
            <span>Live feed: Google Shopping (UAE, AED) offers fetched automatically.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
            <span>Cache: results are reused for up to {PRICE_CACHE_TTL_HOURS} hours to keep prices stable and fast.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
            <span>Fallback: sample data is clearly labelled whenever live data is unavailable.</span>
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="What “live UAE prices” means">
        <p>
          When you search or open a product, Pricely checks its cache for that query. If the
          cached result is older than {PRICE_CACHE_TTL_HOURS} hours — or missing — the price engine requests UAE
          shopping results and normalises retailer name, price, shipping, condition and
          product URL into a comparable offer list.
        </p>
        <p>
          Live results display a freshness badge such as “Live UAE Prices” or “Verified
          Cache” with the last update time. If live pricing isn't connected yet, the feed
          returns no matches, or an upstream error occurs, Pricely falls back to the bundled
          sample catalogue and tells you so. Sample data is demonstration data and never
          presented as live.
        </p>
        <p>
          We do not invent price history for live results. A live product with no recorded
          history shows an honest empty state until real tracking data exists.
        </p>
      </InfoSection>

      <InfoSection title="Seller trust without fake scores">
        <p>
          Sample retailers carry illustrative ShopTrust profiles for demonstration. Live
          retailers discovered through the price feed are marked{" "}
          <span className="font-semibold text-navy">Not yet scored</span> until they have a
          verified profile. Their drawer links directly to a Trustpilot search for that
          retailer name rather than displaying a made-up rating.
        </p>
        <p>
          Store reputation and product authenticity are different signals. Reviews describe
          the shopping experience; they do not prove the item is official UAE stock or
          covered by a manufacturer warranty. That is why every offer labels its warranty
          type, and why our{" "}
          <Link href="/trust-check" className="font-semibold text-electric-dark hover:underline">
            Trust Check
          </Link>{" "}
          tool helps you check a shop independently.
        </p>
      </InfoSection>

      <InfoSection title="Where this prototype stops">
        <p>
          Pricely is a front-end prototype. Wishlists, target price alerts, Trust Check
          checklists and reports are kept in your browser only. There are no user accounts
          yet, so automatic email or push alerts cannot be sent; target prices are saved
          locally until accounts are connected.
        </p>
        <p>
          Outbound retailer links are only tagged when an affiliate program is configured,
          and there are no ads or paid placements in this build. If an affiliate program is
          connected, the{" "}
          <Link
            href="/affiliate-disclosure"
            className="font-semibold text-electric-dark hover:underline"
          >
            affiliate disclosure
          </Link>{" "}
          explains exactly how it works — commissions never affect ranking. Prices, stock
          and warranties are always confirmed on the retailer&apos;s site before purchase.
        </p>
      </InfoSection>

      <InfoNote>
        Spotted a wrong price, a broken link or a suspicious seller?{" "}
        <Link href="/report" className="font-semibold text-electric-dark hover:underline">
          Send a report
        </Link>{" "}
        — reports are saved locally in this prototype. You can also read our{" "}
        <Link href="/privacy" className="font-semibold text-electric-dark hover:underline">
          privacy summary
        </Link>{" "}
        and{" "}
        <Link href="/terms" className="font-semibold text-electric-dark hover:underline">
          terms
        </Link>
        .
      </InfoNote>

      <div className="flex flex-wrap gap-2">
        <Button asChild className="gap-2 bg-electric-dark text-white hover:bg-electric-dark">
          <Link href="/search">
            Compare UAE prices <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button
          asChild
          variant="outline"
          className="gap-2 border-line bg-white text-navy hover:bg-mist"
        >
          <Link href="/trust-check">
            <ShieldCheck className="size-4" />
            Check a store
          </Link>
        </Button>
      </div>
    </InfoPage>
  );
}
