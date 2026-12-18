-- Each extra PIN keeps its own URL button (Ralf, Dec 17).
-- The main PIN keeps using mapsites.mls_url. Null = this PIN's URL stays grey.
-- Additive and backwards compatible: existing rows keep null.

alter table public.mapsite_additional_pins
  add column if not exists listing_url text;

comment on column public.mapsite_additional_pins.listing_url is
  'URL button of this extra PIN only. Null = grey. Never falls back to the Mapsite URL (mapsites.mls_url), which belongs to the main PIN.';
