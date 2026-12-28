import type { Metadata } from "next";
import Link from "next/link";

import { InfoNote, InfoPage, InfoSection } from "@/components/info-page";
import { PRICE_CACHE_TTL_LABEL } from "@/lib/price-config";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Privacy & Local Storage",
  description:
    "An honest summary of what Pricely stores in your browser, how search queries are used, and what happens with Trust Check and reports.",
  path: "/privacy",
});

export default function PrivacyPage() {
  return (
    <InfoPage
      eyebrow="Privacy"
      title="Privacy & Local Storage"
      intro="Pricely is built to work without an account. This page explains exactly what stays in your browser, what is sent when you search, and what never leaves your device."
    >
      <InfoSection title="What stays in your browser">
        <p>
          Wishlist items, target price alerts and reports are stored in your browser&apos;s
          local storage. They are not tied to an account and are not sent to Pricely.
        </p>
        <div className="overflow-x-auto rounded-md border border-line">
          <table className="w-full min-w-[420px] text-left text-xs">
            <thead className="bg-mist/70 text-[10px] uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-3 py-2 font-semibold">Local storage key</th>
                <th className="px-3 py-2 font-semibold">What it holds</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line text-slate-600">
              <tr>
                <td className="px-3 py-2 font-mono text-[10px] text-navy">
                  pricely:wishlist
                </td>
                <td className="px-3 py-2">Product slugs you saved.</td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-mono text-[10px] text-navy">
                  pricely:wishlist-targets
                </td>
                <td className="px-3 py-2">
                  Target price in AED and the time it was saved, per product slug.
                </td>
              </tr>
              <tr>
                <td className="px-3 py-2 font-mono text-[10px] text-navy">
                  pricely:reports
                </td>
                <td className="px-3 py-2">
                  Reports you submit through the report form: type, reference and details.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          You can clear any of this by using the relevant clear/remove controls, or by
          clearing site data for Pricely in your browser. This prototype does not set
          advertising or analytics cookies.
        </p>
      </InfoSection>

      <InfoSection title="Search queries and live prices">
        <p>
          When you search or open a product, your query is sent to Pricely&apos;s own
          <span className="font-mono text-[11px] text-navy"> /api/compare </span>
          route. If the live price engine is configured, that query is forwarded to the
          shopping data provider (SerpApi / Google Shopping, UAE) so relevant offers can be
          returned.
        </p>
        <p>
          To avoid repeat lookups, the normalised query, product details and offers are
          cached for up to {PRICE_CACHE_TTL_LABEL} in Supabase. The cache is for price data — it is not
          used to build a personal profile. When live pricing isn't connected yet, searches
          are matched locally against the sample catalogue and no external price request is
          made.
        </p>
      </InfoSection>

      <InfoSection title="Trust Check does not scrape websites">
        <p>
          The{" "}
          <Link href="/trust-check" className="font-semibold text-electric-dark hover:underline">
            Trust Check
          </Link>{" "}
          tool parses the URL or store name in your browser. Pricely does not request,
          scrape or store the website you paste. The checklist is held in memory while the
          page is open and resets when you leave or reload.
        </p>
        <p>
          Verification buttons open third-party sites such as Trustpilot, Google, who.is and
          Google Transparency Report in a new tab. Those sites have their own privacy
          policies and may set their own cookies once you visit them.
        </p>
      </InfoSection>

      <InfoSection title="Reports">
        <p>
          The report form is a prototype: submitted reports are saved only in your
          browser&apos;s local storage under{" "}
          <span className="font-mono text-[11px] text-navy">pricely:reports</span>. Nothing
          is transmitted to a server, and no email is sent. When a report inbox is connected
          in a future version, this page will be updated to explain where reports go and how
          long they are kept.
        </p>
      </InfoSection>

      <InfoSection title="No accounts yet">
        <p>
          There are no user accounts, sign-in, marketing emails or push notifications in
          this prototype. Target price alerts are stored locally and automatic alerts will
          only activate once accounts are connected, with an updated privacy notice at that
          time.
        </p>
      </InfoSection>

      <InfoSection title="Third-party services">
        <p>
          When enabled, live price lookup uses Supabase for caching and SerpApi for Google
          Shopping data. The app itself is served by our hosting provider, which may keep
          standard request logs. We do not sell personal information.
        </p>
      </InfoSection>

      <InfoNote>
        Questions or corrections about privacy? Use the{" "}
        <Link href="/report" className="font-semibold text-electric-dark hover:underline">
          report form
        </Link>{" "}
        in this prototype, or contact the site operator once a support channel is published.
      </InfoNote>
    </InfoPage>
  );
}
