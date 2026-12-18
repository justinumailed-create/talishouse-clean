-- Standalone photo and short caption per PIN (main PIN + extra PINs).
-- Never pulled from eBooks (Ralf, Dec 17). Additive and backwards compatible.

alter table public.mapsite_additional_pins
  add column if not exists photo_url text,
  add column if not exists caption text;

comment on column public.mapsite_additional_pins.photo_url is
  'Standalone photo URL uploaded for this extra PIN (never pulled from eBooks). Null = no photo.';
comment on column public.mapsite_additional_pins.caption is
  'Short caption displayed on this extra PIN popup when set. Null = no caption.';

alter table public.mapsites
  add column if not exists pin_photo_url text,
  add column if not exists pin_caption text;

comment on column public.mapsites.pin_photo_url is
  'Standalone photo URL uploaded for the main PIN popup (never pulled from eBooks). Null = no photo.';
comment on column public.mapsites.pin_caption is
  'Short caption displayed on the main PIN popup when set. Null = no caption.';
