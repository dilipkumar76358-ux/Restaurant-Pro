-- =============================================================================
-- RestaurantPro — Phase 10 Production Launch Settings (External Links & Rules)
-- Run AFTER 0001–0009 migrations.
-- Strictly additive & non-destructive: preserves all existing tables and rows.
-- =============================================================================

alter table public.restaurant_settings
  add column if not exists zomato_url text not null default '',
  add column if not exists swiggy_url text not null default '',
  add column if not exists instagram_url text not null default '',
  add column if not exists facebook_url text not null default '',
  add column if not exists cod_enabled boolean not null default true,
  add column if not exists min_order_inr integer not null default 0 check (min_order_inr >= 0),
  add column if not exists estimated_prep_minutes integer not null default 30 check (estimated_prep_minutes between 5 and 180),
  add column if not exists delivery_areas_note text not null default '';

notify pgrst, 'reload schema';
