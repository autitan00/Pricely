-- ---------------------------------------------------------------------------
-- Pricely live UAE price engine — 6-hour cache tables
-- ---------------------------------------------------------------------------
-- Apply in Supabase: Dashboard → SQL Editor (or `supabase db push`).
-- Used by GET /api/compare?q=... (service-role client, server-side only).
-- ---------------------------------------------------------------------------

create extension if not exists pgcrypto;

-- One row per normalized search query ----------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null,
  query_normalized text not null unique,
  title text not null,
  image_url text,
  category text,
  last_fetched_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_last_fetched_at_idx
  on public.products (last_fetched_at);

-- One row per live retailer offer for a product ------------------------------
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

-- Row level security: public read-only, writes go through service role -------
alter table public.products enable row level security;
alter table public.offers enable row level security;

drop policy if exists "Public can read products" on public.products;
create policy "Public can read products"
  on public.products for select
  using (true);

drop policy if exists "Public can read offers" on public.offers;
create policy "Public can read offers"
  on public.offers for select
  using (true);
