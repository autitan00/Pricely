import type { Metadata } from "next";
import Link from "next/link";

import { InfoNote, InfoPage, InfoSection } from "@/components/info-page";
import { PRICE_CACHE_TTL_LABEL } from "@/lib/price-config";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Terms & Price Disclaimer",
  description:
    "Clear terms for using Pricely: final prices, stock and warranties are confirmed on the retailer's site, and seller scores and guides are informational.",
  path: "/terms",
});

export default function TermsPage() {
  return (
    <InfoPage
      eyebrow="Terms of use"
      title="Terms & Price Disclaimer"
      intro="Pricely helps you compare offers and check sellers. It is not the retailer, and the final price, stock and warranty are always confirmed on the retailer's own site."
    >
      <InfoSection title="Prototype status">
        <p>
          This site is a demonstration build of Pricely. Features, data sources and
          catalogue content may change or be removed without notice. Sample prices, seller
          scores and trends are labelled as sample or illustrative data and are not real
          market quotes.
        </p>
      </InfoSection>

      <InfoSection title="Prices, stock and availability">
        <p>
          Prices shown on Pricely — including live UAE prices fetched from Google Shopping
          and cached for up to {PRICE_CACHE_TTL_LABEL} — are for comparison only. They can change at any
          time and may not include final delivery charges, duties, payment fees or
          promotions available only on the retailer&apos;s checkout page.
        </p>
        <p>
          Pricely is not a party to any sale. The contract for a product is between you and
          the retailer you buy from. Always confirm the final payable total, stock status,
          condition and delivery estimate on the retailer&apos;s site before paying. We do
          not guarantee that any listed offer is available or error-free.
        </p>
      </InfoSection>

      <InfoSection title="Warranties and authenticity">
        <p>
          Warranty badges reflect what the listing or price feed states, or “Check
          Retailer” when the warranty type is not clear. Pricely does not sell, inspect or
          warrant any product. Confirm the warranty provider, coverage period, region of the
          device and return terms with the retailer or authorised service centre before
          purchase.
        </p>
        <p>
          A store&apos;s reputation and an individual product&apos;s authenticity are
          separate questions. Read our guide on{" "}
          <Link
            href="/guides/uae-official-tdra-warranty-vs-seller-warranty"
            className="font-semibold text-electric-dark hover:underline"
          >
            UAE official vs seller warranty
          </Link>{" "}
          for what to verify.
        </p>
      </InfoSection>

      <InfoSection title="Seller scores, Trust Check and guides">
        <p>
          ShopTrust scores and seller labels are informational signals, not certifications.
          Live retailers that Pricely has not assessed are shown as “Not yet scored”. The
          Trust Check checklist is a self-reported aid computed on your device — it is not a
          safety verdict, a score or a guarantee.
        </p>
        <p>
          Trust Check buttons open third-party websites whose content and availability we do
          not control. Our shopping guides are general education, not legal, tax or financial
          advice. UAE VAT, customs, warranty and consumer rules can change; verify current
          requirements with the retailer, courier or official channels.
        </p>
      </InfoSection>

      <InfoSection title="Affiliate links">
        <p>
          Outbound retailer links may be affiliate links when an affiliate program is
          configured, meaning Pricely may earn a commission at no extra cost to you.
          Commission never affects ranking. See the{" "}
          <Link
            href="/affiliate-disclosure"
            className="font-semibold text-electric-dark hover:underline"
          >
            affiliate disclosure
          </Link>{" "}
          for details.
        </p>
      </InfoSection>

      <InfoSection title="Acceptable use">
        <p>
          Use Pricely lawfully and do not attempt to scrape, overload, reverse-engineer or
          misuse the service or its data sources. External sites you visit through our links
          are governed by their own terms.
        </p>
      </InfoSection>

      <InfoSection title="Limitation and consumer rights">
        <p>
          To the extent permitted by applicable law, Pricely is provided “as is” and is not
          liable for decisions made in reliance on prices, availability, seller information
          or guides. Nothing in these terms excludes or limits rights you have under
          applicable UAE consumer protection law, or liability that cannot lawfully be
          excluded.
        </p>
        <p>
          These terms are a plain-language summary for a prototype and are not a substitute
          for formal legal advice.
        </p>
      </InfoSection>

      <InfoNote tone="amber">
        <span className="font-semibold">Summary:</span> compare here, verify on the
        retailer&apos;s site, and pay through a method that protects you. Questions? Use the{" "}
        <Link href="/report" className="font-semibold text-electric-dark hover:underline">
          report form
        </Link>{" "}
        or read our{" "}
        <Link href="/privacy" className="font-semibold text-electric-dark hover:underline">
          privacy summary
        </Link>
        .
      </InfoNote>
    </InfoPage>
  );
}
