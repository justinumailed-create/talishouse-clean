-- PIN Presentation Page fields for every Mapsite PIN (main + additional).
-- Additive and backwards compatible. Existing listing URLs stay on
-- mapsites.mls_url / mapsite_additional_pins.listing_url.
-- Null JSON = no presentation copy yet; the Presentation Page still opens
-- from a saved URL and shows the external link plus the PIN title/address.

alter table public.mapsites
  add column if not exists main_pin_presentation jsonb;

comment on column public.mapsites.main_pin_presentation is
  'Optional Presentation Page fields for the main PIN. Null = URL-only or empty. Never required.';

alter table public.mapsite_additional_pins
  add column if not exists presentation jsonb;

comment on column public.mapsite_additional_pins.presentation is
  'Optional Presentation Page fields for this extra PIN only. Null = URL-only or empty. Never falls back to the main PIN.';
