-- =============================================================================
-- RestaurantPro (Pista House Kurnool) — Phase 4 Storage Buckets & RLS
-- Buckets:
--   - food-images   (public read; restaurant admin/manager upload/delete inside <restaurant_id>/)
--   - promo-banners (public read; restaurant admin/manager upload/delete inside <restaurant_id>/)
-- =============================================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('food-images', 'food-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('promo-banners', 'promo-banners', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Public read access to published food & promotional imagery
drop policy if exists "Public can view food and banner images" on storage.objects;
create policy "Public can view food and banner images"
  on storage.objects for select
  using (bucket_id in ('food-images', 'promo-banners'));

-- Upload scoped to <restaurant_id>/... folder for authorized staff only
drop policy if exists "Authorized staff upload food and banner images" on storage.objects;
create policy "Authorized staff upload food and banner images"
  on storage.objects for insert
  with check (
    bucket_id in ('food-images', 'promo-banners')
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.has_restaurant_role(
      ((storage.foldername(name))[1])::uuid,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );

drop policy if exists "Authorized staff update food and banner images" on storage.objects;
create policy "Authorized staff update food and banner images"
  on storage.objects for update
  using (
    bucket_id in ('food-images', 'promo-banners')
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.has_restaurant_role(
      ((storage.foldername(name))[1])::uuid,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );

drop policy if exists "Authorized staff delete food and banner images" on storage.objects;
create policy "Authorized staff delete food and banner images"
  on storage.objects for delete
  using (
    bucket_id in ('food-images', 'promo-banners')
    and (storage.foldername(name))[1] ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and public.has_restaurant_role(
      ((storage.foldername(name))[1])::uuid,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );
