/**
 * Single outbound-link wrapper for every "View Deal" / retailer link.
 *
 * Right now it returns the raw retailer URL. When affiliate accounts are
 * approved, enable the relevant block below — no UI or API code needs to
 * change because every outbound link already passes through here.
 */
export function wrapAffiliateUrl(url: string, retailerName: string): string {
  if (!url) return url;

  let clean = url.trim();
  if (!/^https?:\/\//i.test(clean)) {
    clean = `https://${clean}`;
  }

  const retailer = retailerName.trim().toLowerCase();
  const isAmazon = retailer.includes("amazon");

  // -------------------------------------------------------------------------
  // 1) Amazon.ae Associates — append the tracking tag to the product URL.
  // -------------------------------------------------------------------------
  // if (isAmazon && process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG) {
  //   const tagged = new URL(clean);
  //   tagged.searchParams.set("tag", process.env.NEXT_PUBLIC_AMAZON_ASSOCIATE_TAG);
  //   return tagged.toString();
  // }

  // -------------------------------------------------------------------------
  // 2) ArabClicks — deep link through their redirect with our publisher id.
  //    Docs: https://arabclicks.com (deeplink builder)
  // -------------------------------------------------------------------------
  // if (process.env.NEXT_PUBLIC_ARABCLICKS_PUB_ID) {
  //   const params = new URLSearchParams({
  //     pid: process.env.NEXT_PUBLIC_ARABCLICKS_PUB_ID,
  //     url: clean,
  //   });
  //   return `https://go.arabclicks.com/redirect?${params.toString()}`;
  // }

  // -------------------------------------------------------------------------
  // 3) Awin — publisher deep link (awinmid + awinaffid + ued target URL).
  // -------------------------------------------------------------------------
  // if (process.env.NEXT_PUBLIC_AWIN_AFFID) {
  //   const params = new URLSearchParams({
  //     awinmid: process.env.NEXT_PUBLIC_AWIN_MERCHANT_ID ?? "",
  //     awinaffid: process.env.NEXT_PUBLIC_AWIN_AFFID,
  //     ued: encodeURIComponent(clean),
  //   });
  //   return `https://www.awin1.com/cread.php?${params.toString()}`;
  // }

  void isAmazon;
  return clean;
}
