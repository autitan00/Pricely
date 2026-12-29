# Pricely

UAE price comparison prototype built with Next.js 16, React 19, TypeScript and
Tailwind CSS v4. Live offers come from SerpApi (Google Shopping UAE) and are
cached in Supabase; every product page links straight to the exact retailer
product page rather than a portal search page.

## Getting started

```bash
bun install
cp .env.example .env   # fill in the values below
bun run dev --port 4000
```

Quality checks:

```bash
bun run typecheck
bun run build
bun test tests/qa.test.ts          # parser, affiliate, pipeline + cache-path tests
bun tests/price-pipeline.test.ts   # mocked price pipeline + cron tests
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for metadata, sitemap and structured data. Set this in production (e.g. `https://pricely.ae`); without it, Vercel's `VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` are used, and local development falls back to `http://localhost:<PORT>`. |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase project (browser reads, public RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by the price engine and cron to write cache rows and price history. Never expose this or prefix it with `NEXT_PUBLIC_`. |
| `SERPAPI_API_KEY` | SerpApi key for the Google Shopping UAE live feed. |
| `PRICE_CACHE_TTL_HOURS` | How long cached prices stay fresh before `/api/compare` refreshes them (1–168, default `12`). Server routes read this value. |
| `NEXT_PUBLIC_PRICE_CACHE_TTL_HOURS` | Browser copy of the TTL so UI labels match the server. Keep equal to `PRICE_CACHE_TTL_HOURS`. |
| `CRON_SECRET` | Long random string (e.g. `openssl rand -hex 32`) protecting `GET /api/cron/refresh-prices`. Send as `Authorization: Bearer <CRON_SECRET>`. If unset in production the endpoint fails closed with `401`. |
| `SERPAPI_MAX_STORE_PAGES` | Max `google_immersive_product` store pages fetched per product (1–5, default `3`). |
| `AMAZON_AE_TAG` | Optional Amazon.ae Associates tag (e.g. `yourtag-21`). When unset, Amazon URLs are returned untouched. |
| `AFFILIATE_NOON_TEMPLATE`, `AFFILIATE_JUMBO_TEMPLATE`, `AFFILIATE_SHARAFDG_TEMPLATE`, `AFFILIATE_CARREFOUR_TEMPLATE`, `AFFILIATE_MICROLESS_TEMPLATE` | Optional per-retailer deep-link templates. Must be `https://` and contain `{url}`; the validated product URL is URL-encoded into the placeholder. Unset or invalid templates leave merchant URLs untouched. |
| `AFFILIATE_DOMAIN_TEMPLATES_JSON` | Optional JSON object mapping a hostname to an `https://` template containing `{url}`, for any-store coverage. Exact or subdomain match, longest domain wins; spoofs such as `noon.com.evil.com` never match. |
| `SOVRN_COMMERCE_KEY` / `SKIMLINKS_ID` | Optional catch-all sub-affiliate network credentials. Applied only when no Amazon tag or domain template matches. |
| `AFFILIATE_EXCLUDED_DOMAINS` | Optional comma-separated hostnames that must never be wrapped by any layer. |

## Live price pipeline

1. `google_shopping` (gl=ae, hl=en) searches UAE offers.
2. The closest matching result is selected; if it carries an
   `immersive_product_page_token` (or product id), a second
   `google_immersive_product` (`more_stores=true`) call fetches every store
   for that exact product.
3. Each store's `name`, `extracted_price`, shipping, `extracted_total` and
   `link` are read from the same store object. Links pointing at Google hosts,
   `/shopping` redirects or retailer search/category pages are rejected. Offers
   are stored with `link_type = "direct_product"`; anything else is labelled
   `search_fallback` and shown in the UI as a demo search link.
4. Store pages are paginated with both `page_token` and `next_page_token`, up to
   `SERPAPI_MAX_STORE_PAGES` (default 3). Offers from every page are merged with
   the lowest total kept per `(retailer, normalized store URL)`. The response
   reports `totalStores` and `hasMoreStores`.
5. Offers are replaced on each refresh (lowest total first), `products.last_fetched_at`
   is stamped, and a `price_history` snapshot is appended.

## Affiliate links and outbound destinations

All outbound retailer links go through `src/lib/affiliates/wrapLink.ts` and
`src/lib/offer-links.ts`. With no affiliate env vars set, merchant URLs are
returned byte-for-byte. The wrapper is a three-layer waterfall: (1) the
Amazon.ae Associate tag, (2) exact/subdomain domain templates, and (3) optional
Sovrn/Skimlinks catch-all networks. `AFFILIATE_EXCLUDED_DOMAINS` is honoured
before any wrapping. Configured layers only wrap validated HTTPS URLs on the
matching retailer host; ranking is always by total landed cost and never by
commission. Invalid or non-HTTPS destinations fall back to a safe retailer
search URL (or Google Shopping), never an empty/relative/unsafe link.

## Scheduled refresh

`GET /api/cron/refresh-prices` refreshes the 2–3 oldest stale products
(`?limit=2`, clamped 1–3), respecting `PRICE_CACHE_TTL_HOURS`. It returns:

```json
{ "refreshed": 1, "unchanged": 0, "failed": 0, "changes": [ /* price drops/rises */ ], "cacheTtlHours": 12 }
```

### Vercel Cron

`vercel.json` registers a daily job (Vercel Hobby allows one run per day):

```json
{ "crons": [{ "path": "/api/cron/refresh-prices", "schedule": "0 6 * * *" }] }
```

Vercel sends `Authorization: Bearer $CRON_SECRET` automatically once
`CRON_SECRET` is set in the project environment. Use a Vercel Pro plan if you
need a more frequent schedule (for example `0 */6 * * *`).

### cron-job.org (or any external scheduler)

1. Create a job pointing at `https://<your-domain>/api/cron/refresh-prices`.
2. Add a request header:
   - **Name:** `Authorization`
   - **Value:** `Bearer <your CRON_SECRET>`
3. Pick your schedule (for example every 6 hours). Each run refreshes up to
   `limit` stale products so the work is spread across runs.

Without the matching header the endpoint returns `401` and does nothing.

## Demo behavior

When no SerpApi key, Supabase project or cached live row is available, product
pages fall back to bundled demo data. Demo CTAs are labelled
"Search on [Retailer] (demo link)" and the price history card shows an
honest "tracking started" state until at least two real snapshots exist.
