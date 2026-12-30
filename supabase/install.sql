-- ---------------------------------------------------------------------------
-- Pricely — single combined, idempotent schema install
-- Run once in Supabase SQL Editor:
--   https://supabase.com/dashboard/project/kedywjtytelptwllrknb/sql/new
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- Products -------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  query_normalized text not null unique,
  title text not null,
  image_url text,
  image_urls text[],
  category text,
  last_fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_last_fetched_at_idx
  on public.products (last_fetched_at);

-- Existing installs created before the gallery column existed.
alter table public.products
  add column if not exists image_urls text[];

-- Offers ---------------------------------------------------------------------
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  retailer_name text not null,
  base_price_aed numeric(12, 2) not null check (base_price_aed >= 0),
  shipping_aed numeric(12, 2) not null default 0 check (shipping_aed >= 0),
  total_price_aed numeric(12, 2) not null check (total_price_aed >= 0),
  condition text not null default 'New',
  warranty_type text not null default 'Check Retailer',
  in_stock boolean not null default true,
  product_url text not null,
  trustpilot_search_url text not null,
  fetched_at timestamptz not null default now()
);

create index if not exists offers_product_total_idx
  on public.offers (product_id, total_price_aed asc);

alter table public.offers
  add column if not exists link_type text not null default 'search_fallback';

alter table public.offers
  drop constraint if exists offers_link_type_check;

alter table public.offers
  add constraint offers_link_type_check
  check (link_type in ('direct_product', 'search_fallback'));

-- Price history --------------------------------------------------------------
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

-- Row level security: public read-only, writes via service role --------------
alter table public.products enable row level security;
alter table public.offers enable row level security;
alter table public.price_history enable row level security;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  using (true);

drop policy if exists "Public can read offers" on public.offers;
create policy "Public can read offers"
  on public.offers for select
  using (true);

drop policy if exists "Public can read price history" on public.price_history;
create policy "Public can read price history"
  on public.price_history for select
  using (true);
