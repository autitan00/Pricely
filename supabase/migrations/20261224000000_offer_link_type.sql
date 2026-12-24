-- ---------------------------------------------------------------------------
-- Pricely — classify outbound offer links
-- ---------------------------------------------------------------------------
-- `direct_product` means the URL points at the exact retailer product page.
-- `search_fallback` covers safe retailer search links and demo links.
-- ---------------------------------------------------------------------------

alter table public.offers
  add column if not exists link_type text not null default 'search_fallback';

alter table public.offers
  drop constraint if exists offers_link_type_check;

alter table public.offers
  add constraint offers_link_type_check
  check (link_type in ('direct_product', 'search_fallback'));
