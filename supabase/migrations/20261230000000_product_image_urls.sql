-- Optional product gallery.
--
-- SerpApi's `google_immersive_product` response exposes several real photos per
-- product (merchant originals first). `image_url` stays the single canonical
-- image for backward compatibility; this nullable array holds up to six
-- additional validated photos for the detail-page gallery.
--
-- Safe to apply after existing data: older rows simply have NULL and the UI
-- falls back to `image_url`.

alter table public.products
  add column if not exists image_urls text[];

comment on column public.products.image_urls is
  'Optional gallery of validated HTTPS product photos, best first (max 6).';
