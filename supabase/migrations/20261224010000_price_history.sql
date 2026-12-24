-- ---------------------------------------------------------------------------
-- Pricely — real recorded price history
-- ---------------------------------------------------------------------------
-- One row per successful refresh. Written by /api/compare on-demand refreshes
-- and by the secured GET /api/cron/refresh-prices job.
-- ---------------------------------------------------------------------------

create table if not exists public.price_history (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  lowest_total_aed numeric(12, 2) not null check (lowest_total_aed >= 0),
  lowest_retailer text not null,
  offer_count integer not null default 0 check (offer_count >= 0),
  recorded_at timestamptz not null default now()
);

create index if not exists price_history_product_recorded_idx
  on public.price_history (product_id, recorded_at desc);

alter table public.price_history enable row level security;

drop policy if exists "Public can read price history" on public.price_history;
create policy "Public can read price history"
  on public.price_history for select
  using (true);
