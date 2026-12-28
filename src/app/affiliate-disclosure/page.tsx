import type { Metadata } from "next";
import Link from "next/link";

import { InfoNote, InfoPage, InfoSection } from "@/components/info-page";
import { hasAmazonAssociateTag } from "@/lib/affiliates/wrapLink";
import { createMetadata } from "@/lib/seo";

export const metadata: Metadata = createMetadata({
  title: "Affiliate Disclosure",
  description:
    "How Pricely may earn from retailer links, why ranking is never for sale, and how future ads or sponsorships would be labelled.",
  path: "/affiliate-disclosure",
});

export default function AffiliateDisclosurePage() {
  const amazonAssociate = hasAmazonAssociateTag();

  return (
    <InfoPage
      eyebrow="Transparency"
      title="Affiliate Disclosure"
      intro="Pricely is reader-supported. If we earn a commission when you buy through a link on this site, we want you to know exactly how that works — and what it never changes."
    >
      <InfoSection title="How retailer links may work">
        <p>
          Some links from Pricely to a retailer may be affiliate links. If you click one and
          buy something, the retailer may pay Pricely a small commission. You do not pay
          more because of it, and the price you see on Pricely is not increased to cover it.
        </p>
        <p>
          Our link wrapper validates the destination URL and, when an affiliate program is
          configured, applies the relevant tracking tag or network deep-link. Supported
          programs are optional: Amazon.ae Associates, approved templates for Noon, Jumbo,
          Sharaf DG, Carrefour UAE and Microless, plus config-driven templates for other
          retailers and sub-affiliate networks such as Sovrn Commerce and Skimlinks. When a
          program is not configured, the link opens the retailer&apos;s page unchanged.
        </p>
        {amazonAssociate ? (
          <p className="font-medium text-navy">
            As an Amazon Associate I earn from qualifying purchases.
          </p>
        ) : null}
      </InfoSection>

      <InfoSection title="Ranking is never for sale">
        <p>
          Offers are ranked strictly by{" "}
          <span className="font-semibold text-navy">total landed cost</span> — base price
          plus shipping — with out-of-stock offers always last. Commission rates,
          partnerships and advertising spend never influence the order.
        </p>
        <p>
          Whether a retailer pays us or not, a cheaper delivered offer ranks above a more
          expensive one. Seller trust scores and warranty badges are shown as context and do
          not affect price ranking. You can filter the list yourself at any time.
        </p>
      </InfoSection>

      <InfoSection title="Future ads and sponsorships">
        <p>
          If Pricely introduces display advertising, sponsored placements or brand
          partnerships in future, they will be clearly labelled as advertising or
          sponsorship and kept separate from organic price rankings.
        </p>
        <ul className="space-y-2 rounded-md border border-line bg-mist/50 p-4 text-xs text-slate-600">
          <li className="flex items-start gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
            <span>Sponsored content will never be disguised as an organic lowest price.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
            <span>Advertisers will not be able to edit shopping guides, seller notes or scores.</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-electric-dark" />
            <span>Any change to this model will be reflected on this page.</span>
          </li>
        </ul>
      </InfoSection>

      <InfoSection title="External stores are not our shop">
        <p>
          Pricely does not sell products. When you click through to a retailer, you are
          dealing directly with that business — its prices, stock, delivery, returns and
          warranty terms apply. A link or a ranking is not an endorsement or a guarantee of
          the seller.
        </p>
        <p>
          Always confirm the final price, warranty type and returns policy on the
          retailer&apos;s checkout page. If a deal looks unusually cheap, run a{" "}
          <Link href="/trust-check" className="font-semibold text-electric-dark hover:underline">
            Trust Check
          </Link>{" "}
          before paying, and read our guide on{" "}
          <Link
            href="/guides/spot-suspicious-online-electronics-stores-uae"
            className="font-semibold text-electric-dark hover:underline"
          >
            spotting suspicious online stores
          </Link>
          .
        </p>
      </InfoSection>

      <InfoNote tone="amber">
        <span className="font-semibold">Note:</span> affiliate programs only activate when
        their credentials are configured in the server environment. Rankings always remain
        cost-only.
      </InfoNote>
    </InfoPage>
  );
}
