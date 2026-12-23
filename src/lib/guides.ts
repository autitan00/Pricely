export type GuideIconKey = "warranty" | "calculator" | "shield" | "store";

export interface GuideSection {
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  callout?: {
    title: string;
    body: string;
  };
}

export interface Guide {
  slug: string;
  category: string;
  title: string;
  excerpt: string;
  readMinutes: number;
  updated: string;
  icon: GuideIconKey;
  coverImage: string;
  coverCredit: string;
  takeaways: string[];
  sections: GuideSection[];
  relatedSlugs: string[];
}

export const guides: Guide[] = [
  {
    slug: "uae-official-tdra-warranty-vs-seller-warranty",
    category: "Warranty & authenticity",
    title: "UAE Official (TDRA) Warranty vs. Seller Warranty: What Actually Changes",
    excerpt:
      "The same phone can be listed at two very different prices for one reason: who stands behind it when something goes wrong. Here is what an official UAE warranty really covers, what a seller warranty means, and how to verify which one you are buying.",
    readMinutes: 7,
    updated: "December 2026",
    icon: "warranty",
    coverImage: "/images/guides/warranty.jpg",
    coverCredit: "Photo: Mr.ちゅらさん / CC BY-SA 4.0",
    takeaways: [
      "A UAE official warranty is backed by the manufacturer or its authorised UAE distributor and serviced through authorised centres.",
      "A seller warranty is fulfilled by the shop that sold you the device — the repair route, parts and speed depend on that business.",
      "TDRA compliance and warranty type are related but not identical: check the device label, model/region code, IMEI and invoice.",
      "A cheaper seller-warranty price can be worth it, but only if you understand the repair route and get the terms in writing.",
    ],
    sections: [
      {
        heading: "Why two identical-looking phones have different warranties",
        paragraphs: [
          "You search for a phone and find the same model at a major UAE retailer and at an unfamiliar online shop. The shop is cheaper by a few hundred dirhams. In many cases the hardware is the same, but the after-sales route is completely different.",
          "UAE official stock is brought into the country through the manufacturer's authorised distribution channel. Seller-warranty stock may come through a regional wholesaler, a parallel import route or another market entirely. The box may look sealed and the phone may be genuine, but the warranty is handled by whoever sold it.",
          "That difference matters most for expensive devices with sealed components: phones, laptops, tablets, consoles and cameras. A warranty issue on those products can mean a mainboard, display or battery repair that costs a large share of the purchase price.",
        ],
      },
      {
        heading: "What a UAE official warranty usually includes",
        paragraphs: [
          "In the UAE, a manufacturer-backed warranty is normally administered by the brand's local distributor or authorised service partner. When you make a claim, you deal with an authorised service centre rather than the shop that sold you the device.",
          "For telecom devices, the TDRA (Telecommunications and Digital Government Regulatory Authority) regulates equipment sold and used on UAE networks. A compliant device carries the required TDRA label and is approved for use with local networks. TDRA compliance is a regulatory mark, not a warranty itself; the warranty comes from the manufacturer or distributor.",
        ],
        bullets: [
          "Service through the brand's authorised UAE service centres.",
          "Repairs normally use approved parts and follow the brand's standard warranty terms.",
          "Warranty is usually tied to the device's IMEI or serial number and the original invoice.",
          "The device is more likely to match the UAE retail configuration, including charger plug and regional software.",
          "Resale value is generally stronger because the next buyer can verify official UAE stock.",
        ],
      },
      {
        heading: "What a seller warranty actually means",
        paragraphs: [
          "A seller warranty is a promise from the retailer that it will handle defects for a stated period. That can be a perfectly reasonable arrangement — many established independent shops stand behind their stock and repair or replace quickly.",
          "The catch is that the terms are only as strong as the seller and the wording. A seller warranty may route repairs to an in-house technician or a third-party workshop, may use refurbished parts, may exclude labour or water damage, or may require you to ship the device back at your own cost.",
          "It may also be described as an “international warranty” or “regional warranty”. Those labels are not interchangeable: an international warranty may not be honoured at a UAE service centre, and it may only cover certain countries or require proof of purchase from an authorised seller.",
        ],
        bullets: [
          "Ask who performs the repair: the brand's authorised centre, a third-party workshop or the shop itself.",
          "Get the warranty length, coverage and exclusions in writing before paying.",
          "Confirm whether the invoice shows the shop's legal name and a VAT-inclusive price.",
          "Ask whether the device is new, sealed and UAE-region stock — and get the answer on the record.",
        ],
      },
      {
        heading: "What actually changes for you",
        paragraphs: [
          "The biggest practical change is where you go when something fails. With an official warranty you usually book directly with the brand's service centre. With a seller warranty you go back to the shop, and the shop decides how to resolve it.",
          "Turnaround time, parts quality and your leverage if the shop stops responding are the real variables. That is why a seller-warranty discount should be weighed against the cost of a worst-case repair — not just the percentage off today.",
        ],
      },
      {
        heading: "How to verify the warranty before you pay",
        paragraphs: [
          "If an offer claims UAE official warranty, you can usually confirm the basics before money changes hands. A legitimate seller should not hesitate to answer these questions.",
        ],
        bullets: [
          "Compare the model code and region suffix on the box, the device settings and the invoice.",
          "Check that the IMEI printed on the box matches the phone's IMEI (dial *06# on most phones).",
          "Look for the TDRA label on the packaging and confirm the model is approved for UAE networks.",
          "Call or check the brand's authorised UAE service centre using the device IMEI before paying.",
          "Read the warranty card: who honours it, for how long, and whether the invoice must come from an authorised seller.",
        ],
        callout: {
          title: "Warranty type is not the same as authenticity",
          body: "A seller-warranty phone can be completely genuine, and a device with a convincing box can still be a regional variant with different network or charger specs. Check warranty route, region variant and seller identity separately.",
        },
      },
      {
        heading: "So which one should you buy?",
        paragraphs: [
          "For a newly launched flagship phone or laptop, the official UAE warranty is usually worth a meaningful premium because a major repair is expensive and a regional variant can be awkward to service.",
          "For older models, accessories, or a device where the price gap is large and the shop is an established UAE business with a written warranty, a seller warranty can be a sensible trade-off. The key is to know which one you are choosing rather than assuming every listing is official stock.",
          "On Pricely, every offer carries a warranty badge, from “UAE Official Warranty” to “Seller Warranty” to “Check Retailer” for live listings that don't state it. Use it as a prompt to confirm the details on the retailer's page before checkout.",
        ],
      },
    ],
    relatedSlugs: [
      "spot-suspicious-online-electronics-stores-uae",
      "major-marketplaces-vs-independent-uae-shops",
    ],
  },
  {
    slug: "calculate-true-landed-cost-uae",
    category: "Landed-cost maths",
    title: "How to Calculate True Landed Cost (Price + Shipping + VAT + Duties)",
    excerpt:
      "A sticker price is only the start. This step-by-step formula shows how shipping, 5% VAT, customs duty and courier handling fees can change the real amount you pay — and when they don't apply.",
    readMinutes: 8,
    updated: "December 2026",
    icon: "calculator",
    coverImage: "/images/guides/landed-cost.jpg",
    coverCredit: "Photo: Meanwell Packaging / CC BY 2.0",
    takeaways: [
      "Landed cost is everything you pay to get the item to your door — not just the product price.",
      "UAE retail prices normally already include 5% VAT; cross-border imports can add VAT, customs duty and handling fees on top.",
      "Always check whether a price is VAT-inclusive before adding VAT again.",
      "Pricely ranks in-stock offers by base price plus shipping; confirm final duties and fees on the retailer's checkout page.",
    ],
    sections: [
      {
        heading: "The simple formula",
        paragraphs: [
          "Landed cost is the total you actually pay to receive the product. A useful formula to keep in mind is:",
        ],
        callout: {
          title: "Landed cost",
          body: "Product price + shipping + insurance or handling + customs duty + VAT due at import + payment or currency fees − discounts = landed cost.",
        },
      },
      {
        heading: "Step 1: Check whether VAT is already included",
        paragraphs: [
          "Most UAE retailers display prices inclusive of 5% VAT, because that is what you pay at checkout. If a local offer says “AED 3,000, VAT included”, do not add another 5% — it is already inside the number.",
          "Cross-border purchases are different. A store shipping from outside the UAE may show a pre-tax price, or a price that excludes local import charges. In that case, VAT and duty can be collected by the courier before delivery.",
          "Before comparing two offers, put them on the same footing: VAT-inclusive delivered price versus VAT-exclusive plus expected import charges.",
        ],
      },
      {
        heading: "Step 2: Add the real shipping cost",
        paragraphs: [
          "Shipping is more than the line labelled “delivery”. Look for remote-area surcharges, scheduled-delivery fees, cash-on-delivery fees, per-seller shipping on marketplaces and any charge for splitting an order into multiple shipments.",
          "A “free shipping over AED 200” threshold only helps if your basket reaches it. If adding a filler item costs more than the delivery fee, the delivery fee is cheaper.",
        ],
      },
      {
        heading: "Step 3: Account for customs duty",
        paragraphs: [
          "The UAE generally applies a 5% customs duty on the customs value of many imported goods, calculated on cost, insurance and freight (CIF). Low-value shipment relief and specific product rules can change, and enforcement is handled by the courier and customs, so treat any calculation as an estimate.",
          "For a locally stocked item bought inside the UAE, you normally do not pay import duty at checkout — it was already handled when the retailer imported the stock. Duty mainly matters for direct cross-border orders.",
        ],
      },
      {
        heading: "Step 4: Add VAT on imports if it applies",
        paragraphs: [
          "Imports can attract 5% VAT in addition to duty. VAT on imports is commonly calculated on the customs value plus duty and transport costs, not just the product price. The exact breakdown is shown on the courier's customs invoice or payment request.",
          "This is the step people miss: adding 5% only to the item price understates the total, because duty and shipping can also be part of the VAT base.",
        ],
      },
      {
        heading: "Step 5: Add the small fees that break the comparison",
        paragraphs: [
          "Small charges decide close calls. Check for card processing fees, currency conversion margins (if paying in USD or another currency), courier disbursement or advance-fee charges, and restocking fees if you return the item.",
        ],
        bullets: [
          "Paying in a foreign currency: your bank's exchange rate plus a conversion fee can add several percent.",
          "Cash on delivery: some couriers charge an extra handling fee.",
          "Returns: who pays return shipping, and is the original delivery fee refunded?",
          "Bundles: a “free” case or charger is only free if you actually need it and the total is still lower.",
        ],
      },
      {
        heading: "Worked example: local stock vs a cross-border bargain",
        paragraphs: [
          "These numbers are illustrative and use a 5% duty and 5% VAT assumption. The point is the method, not the exact rates — always confirm current rules and the courier's quote.",
          "UAE local store: AED 3,000 including VAT and free delivery. Landed cost = AED 3,000.",
          "Cross-border order: AED 2,700 item + AED 90 shipping = AED 2,790 CIF. Customs duty at 5% = AED 139.50. VAT at 5% on AED 2,929.50 = AED 146.48. Add a AED 25 courier handling fee. Landed cost = AED 3,100.98.",
          "The cross-border listing looked AED 300 cheaper, but after duty, VAT and handling it was about AED 101 more expensive. It may also arrive later and with a different warranty route.",
        ],
      },
      {
        heading: "How this maps to Pricely",
        paragraphs: [
          "Pricely's “total landed cost” adds the base price and shipping shown on an offer, and every offer flags whether VAT is included. That makes local offers directly comparable and keeps the ranking transparent.",
          "For imported or marketplace offers, duties and courier fees may still be added at checkout and are not part of the feed. Treat the Pricely total as a consistent starting point, then confirm the final payable amount on the retailer's page before you pay.",
        ],
      },
    ],
    relatedSlugs: [
      "uae-official-tdra-warranty-vs-seller-warranty",
      "major-marketplaces-vs-independent-uae-shops",
    ],
  },
  {
    slug: "spot-suspicious-online-electronics-stores-uae",
    category: "Seller trust",
    title: "How to Spot Suspicious Online Electronics Stores Before You Pay",
    excerpt:
      "A low price is not proof of a scam, and a polished website is not proof of a safe shop. Use this practical checklist to separate unusual-but-legitimate sellers from stores you should walk away from.",
    readMinutes: 7,
    updated: "December 2026",
    icon: "shield",
    coverImage: "/images/guides/seller-trust.jpg",
    coverCredit: "Photo: Shixart1985 / CC BY 2.0",
    takeaways: [
      "Look for a pattern of risk signals, not a single red flag.",
      "Check the domain, company details, address, returns policy and payment methods before paying.",
      "Card payments and marketplace checkout offer more protection than direct bank transfers or payment links.",
      "Reviews describe the shopping experience; they do not prove product authenticity or warranty coverage.",
    ],
    sections: [
      {
        heading: "Start with the store, not the deal",
        paragraphs: [
          "When an unfamiliar UAE electronics shop advertises a price far below the major retailers, the first question is not “is this a scam?” but “who exactly am I paying?” A legitimate independent shop can beat big-box prices on older stock, clearance models or bulk purchases. A risky store often hides basic company information.",
          "Open the store's contact page and look for a UAE physical address, a landline number, a company or trade licence name, and a returns policy. A mobile number and a WhatsApp link alone are not enough if something goes wrong.",
        ],
      },
      {
        heading: "Run the quick external checks",
        paragraphs: [
          "Use the Pricely Trust Check tool to paste the store's website. It builds links to public checks for that exact domain — no scraping and no account needed.",
        ],
        bullets: [
          "Trustpilot reviews: read recent low-star reviews for patterns like non-delivery or refused refunds, not just the average score.",
          "Google search for the store name plus “reviews UAE” or “scam”: look for forum threads, complaints or news coverage.",
          "WHOIS / domain age: a domain registered last month is not automatically fraudulent, but it means there is little history to rely on.",
          "Google Safe Browsing: checks for malware, phishing and deceptive sites. A clean result does not guarantee good service.",
        ],
        callout: {
          title: "These checks are a starting point",
          body: "A new domain can belong to a real new business, and an old domain can change hands. Combine the external checks with the store's own answers, payment protection and warranty terms.",
        },
      },
      {
        heading: "Red flags worth taking seriously",
        paragraphs: [
          "One odd detail is rarely enough to walk away. A cluster of these signals is a stronger reason to pause.",
        ],
        bullets: [
          "Payment only by direct bank transfer, crypto, gift cards or a payment link sent over chat.",
          "Prices far below every major UAE retailer for a high-demand, sealed device with “limited stock”.",
          "No physical address, no landline and no legal company name anywhere on the site.",
          "Return policy is missing, vague, or says “no returns on opened items” with no exceptions for faults.",
          "Every colour and storage option is in stock at the same unlikely discount.",
          "Heavy pressure tactics: countdown timers, “last unit”, or asking you to pay quickly to “lock the price”.",
          "Reviews that are all five stars, posted in a short burst, with generic wording.",
          "The seller asks you to move the conversation to WhatsApp and pay outside the marketplace.",
        ],
      },
      {
        heading: "Questions to ask before you pay",
        paragraphs: [
          "A trustworthy seller answers basic questions in writing without becoming defensive. If the answers are evasive, that itself is useful information.",
        ],
        bullets: [
          "Is the item new, sealed and UAE-region stock?",
          "Is the warranty UAE official, seller warranty or international — and who performs repairs?",
          "Will the invoice show the company's legal name and a VAT-inclusive total?",
          "What is the return window, who pays return shipping, and how are refunds processed?",
          "When will the item ship, and can I get a tracking number?",
        ],
      },
      {
        heading: "Pay in a way that gives you a route back",
        paragraphs: [
          "Payment method is one of the few things you control. A credit card or a major marketplace checkout may give you a chargeback or dispute process if the item never arrives or is not as described. Direct bank transfer usually does not.",
          "For cash on delivery, inspect the box and, where possible, the device before handing over cash. Check that the model, IMEI and seals match what was advertised. Avoid paying a deposit by transfer to “reserve” stock from a seller you have not verified.",
        ],
      },
      {
        heading: "If something goes wrong",
        paragraphs: [
          "Document everything: product page screenshots, chat messages, invoice, payment receipt and tracking. Contact the retailer in writing first and give a clear deadline for a fix or refund.",
          "If you paid by card, ask your card issuer about a chargeback. For consumer disputes in the UAE, use the official consumer protection channels; for suspected fraud, report it to the relevant UAE authorities. Do not send more money to “release” an order or “unlock” a refund.",
        ],
      },
      {
        heading: "Reputation is not authenticity",
        paragraphs: [
          "A store can have friendly service and fast delivery while still selling regional variants or seller-warranty stock. Conversely, a lesser-known shop may be completely honest but simply new. Keep the two checks separate: verify the business and payment protection, then verify the product's warranty, region and authenticity separately.",
        ],
      },
    ],
    relatedSlugs: [
      "uae-official-tdra-warranty-vs-seller-warranty",
      "major-marketplaces-vs-independent-uae-shops",
    ],
  },
  {
    slug: "major-marketplaces-vs-independent-uae-shops",
    category: "Where to buy",
    title: "Major Marketplaces vs. Independent UAE Shops: When the Cheaper Price Is Worth It",
    excerpt:
      "Marketplaces, authorised retailers and independent shops each solve a different problem. This guide gives you a simple framework for deciding when a lower price is worth the trade-offs — and when it isn't.",
    readMinutes: 7,
    updated: "December 2026",
    icon: "store",
    coverImage: "/images/guides/where-to-buy.jpg",
    coverCredit: "Photo: DUSOAM 68 HNWUA / CC0",
    takeaways: [
      "On marketplaces, the seller matters as much as the platform — check who is selling and who is fulfilling.",
      "Authorised retailers charge more but usually offer the simplest official warranty and returns route.",
      "Independent shops can be genuinely cheaper; weigh the gap against repair risk, warranty and payment protection.",
      "Use Pricely's warranty badges, store-scope filter and seller checks before choosing the cheapest listing.",
    ],
    sections: [
      {
        heading: "Three kinds of seller, three different trade-offs",
        paragraphs: [
          "A UAE electronics search usually returns three broad groups: major marketplaces, authorised retailers and independent shops. They are not ranked by trustworthiness in that order — each has a different mix of price, convenience, warranty and recourse.",
          "The useful question is not “which type is best?” but “what am I giving up for this price, and can I accept that trade-off on this particular product?”",
        ],
      },
      {
        heading: "Major marketplaces: check the seller behind the listing",
        paragraphs: [
          "Marketplaces host many sellers under one familiar checkout. That is convenient and usually gives you platform-level returns and payment protection, but the listing can change seller without changing the product page. Always check the “sold by” and “fulfilled by” details.",
          "A marketplace listing fulfilled by the platform may be straightforward to return. A listing shipped directly by a third-party seller may have longer delivery, different warranty terms and a slower return process. Reviews for the product are not reviews of the seller.",
        ],
        bullets: [
          "Look for the seller's name, rating and recent feedback — especially for the same category.",
          "Check whether the item is fulfilled by the marketplace or dispatched by the seller.",
          "Confirm warranty type and whether the invoice comes from the seller or the platform.",
          "Compare total price including shipping, not just the headline.",
        ],
      },
      {
        heading: "Authorised retailers: the lowest-risk route for expensive launches",
        paragraphs: [
          "Authorised retailers and brand stores usually cost more. In exchange you normally get official UAE stock, a manufacturer-backed warranty, a physical presence or established support channel, and a predictable returns process.",
          "For a newly launched flagship phone, a high-end laptop or a device you rely on daily, that simplicity is often worth a real premium. The cost of one major repair can easily exceed the difference in purchase price.",
        ],
      },
      {
        heading: "Independent UAE shops: when the cheaper price can be worth it",
        paragraphs: [
          "Independent shops can be the best value in the market. They may have older models at clearance prices, bulk-bought stock, or personal service that large retailers do not offer. Some are authorised resellers themselves; others sell regional stock with a seller warranty.",
          "The price can absolutely be worth it. The risk is that the warranty and returns route depends heavily on that one business, and the device may not be UAE-region stock. That is why the decision should rest on verified facts rather than the size of the discount alone.",
        ],
        bullets: [
          "Verify the business: address, landline, company name and trade licence details.",
          "Get the warranty provider and period in writing, including who handles repairs.",
          "Confirm the item is new, sealed and UAE stock if that is what the listing claims.",
          "Pay by card or a protected method where possible; avoid direct bank transfer.",
          "Check the return window and who pays return shipping.",
        ],
      },
      {
        heading: "A simple way to weigh the price gap",
        paragraphs: [
          "Instead of asking whether a deal is “too good”, compare the saving with the risk you are taking on. A small discount that gives up an official warranty is usually a poor trade on a high-value device. A larger discount on an older model from a verifiable shop with a clear warranty can be excellent value.",
          "Rough way to think about it: if the price difference is smaller than the likely cost of one major repair, the official-warranty option is often the better expected value. If the difference is well above that and the seller checks out, the cheaper option becomes more attractive.",
        ],
        callout: {
          title: "There is no universal percentage",
          body: "The right trade-off depends on the product, how long you plan to keep it, how much a repair would cost and how well you have verified the seller. Use the framework, not a fixed rule.",
        },
      },
      {
        heading: "How Pricely helps you compare",
        paragraphs: [
          "Pricely ranks in-stock offers strictly by total landed cost: base price plus shipping. Seller payments never change the order. Each offer shows its store type, warranty badge and whether it is a marketplace, authorised retailer or independent shop.",
          "Use the “Authorized & major only” filter to hide independent shops, or leave it on to see the full price range. Open the seller trust drawer to check reputation, then use Trust Check for any store you do not recognise. The cheapest listing is only a starting point — the best purchase is the one with no surprises.",
        ],
      },
    ],
    relatedSlugs: [
      "uae-official-tdra-warranty-vs-seller-warranty",
      "calculate-true-landed-cost-uae",
    ],
  },
];

export function getGuide(slug: string): Guide | undefined {
  return guides.find((guide) => guide.slug === slug);
}

export function getRelatedGuides(guide: Guide): Guide[] {
  return guide.relatedSlugs
    .map((slug) => getGuide(slug))
    .filter((item): item is Guide => Boolean(item));
}
