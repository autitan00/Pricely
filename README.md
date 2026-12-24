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
bun tests/price-pipeline.test.ts   # mocked price pipeline + cron tests
```

## Environment variables

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for metadata, sitemap and structured data. |
| `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public Supabase project (browser reads, public RLS). |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only key used by the price engine and cron to write cache rows and price history. |
| `SERPAPI_API_KEY` | SerpApi key for the Google Shopping UAE live feed. |
| `PRICE_CACHE_TTL_HOURS` | How long cached prices stay fresh before `/api/compare` refreshes them (1–168, default `12`). Server routes read this value. |
| `NEXT_PUBLIC_PRICE_CACHE_TTL_HOURS` | Browser copy of the TTL so UI labels match the server. Keep equal to `PRICE_CACHE_TTL_HOURS`. |
| `CRON_SECRET` | Long random string (e.g. `openssl rand -hex 32`) protecting `GET /api/cron/refresh-prices`. Send as `Authorization: Bearer <CRON_SECRET>`. If unset in production the endpoint fails closed with `401`. |

## Live price pipeline

1. `google_shopping` (gl=ae, hl=en) searches UAE offers.
2. The closest matching result is selected; if it carries an
   `immersive_product_page_token` (or product id), a second
   `google_immersive_product` (`more_stores=true`) call fetches every store
   for that exact product.
3. Each store's `name`, `extracted_price`, shipping, `extracted_total` and
   `link` are read from the same store object. Links pointing at Google hosts
   or `/shopping` redirects are rejected. Offers are stored with
   `link_type = "direct_product"`; anything else is labelled `search_fallback`
   and shown in the UI as a demo search link.
4. Offers are replaced on each refresh (lowest total first), `products.last_fetched_at`
   is stamped, and a `price_history` snapshot is appended.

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
