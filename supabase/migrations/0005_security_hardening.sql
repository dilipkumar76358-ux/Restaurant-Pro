-- =============================================================================
-- RestaurantPro — Phase 6 Security Hardening & Index Migration
-- Run AFTER 0001_schema_and_rls.sql, 0002_storage.sql, 0003_saas_multi_tenant.sql,
-- and 0004_table_grants.sql.
-- Strictly additive & non-destructive: preserves all existing tables, rows, and accounts.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Missing Multi-Tenant Performance Index
-- -----------------------------------------------------------------------------
create index if not exists idx_restaurant_staff_rest_active
  on public.restaurant_staff(restaurant_id, is_active);

-- -----------------------------------------------------------------------------
-- 2. Active-Tenant Helper Function (SECURITY DEFINER, locked search_path)
-- -----------------------------------------------------------------------------
create or replace function public.is_restaurant_active(target_restaurant_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.restaurants r
    where r.id = target_restaurant_id
      and r.status = 'active'
      and r.is_active = true
  );
$$;

grant execute on function public.is_restaurant_active(uuid) to anon, authenticated;

-- -----------------------------------------------------------------------------
-- 3. Tighten Public SELECT RLS Policies to Block Suspended / Onboarding Tenants
--    Authorized restaurant staff and Platform Super Admin retain full access.
-- -----------------------------------------------------------------------------

-- 3.1 Menu Categories
drop policy if exists "Public reads active categories" on public.menu_categories;
create policy "Public reads active categories"
  on public.menu_categories for select
  using (
    (is_active = true and public.is_restaurant_active(restaurant_id))
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

-- 3.2 Menu Items
drop policy if exists "Public reads published active menu items" on public.menu_items;
create policy "Public reads published active menu items"
  on public.menu_items for select
  using (
    (is_published = true and is_active = true and public.is_restaurant_active(restaurant_id))
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

-- 3.3 Promotions
drop policy if exists "Public reads active in-window promotions" on public.promotions;
create policy "Public reads active in-window promotions"
  on public.promotions for select
  using (
    (
      is_active = true
      and public.is_restaurant_active(restaurant_id)
      and (starts_at is null or starts_at <= timezone('utc', now()))
      and (ends_at is null or ends_at >= timezone('utc', now()))
    )
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );

-- 3.4 Homepage Banners
drop policy if exists "Public reads active in-window banners" on public.homepage_banners;
create policy "Public reads active in-window banners"
  on public.homepage_banners for select
  using (
    (
      is_active = true
      and public.is_restaurant_active(restaurant_id)
      and (starts_at is null or starts_at <= timezone('utc', now()))
      and (ends_at is null or ends_at >= timezone('utc', now()))
    )
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager']::public.app_role[]
    )
  );

-- 3.5 Restaurant Settings
drop policy if exists "Public reads restaurant settings" on public.restaurant_settings;
create policy "Public reads restaurant settings"
  on public.restaurant_settings for select
  using (
    public.is_restaurant_active(restaurant_id)
    or public.has_restaurant_role(
      restaurant_id,
      array['restaurant_admin', 'restaurant_manager', 'kitchen_staff']::public.app_role[]
    )
  );

notify pgrst, 'reload schema';
