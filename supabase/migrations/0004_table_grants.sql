-- =============================================================================
-- RestaurantPro — Phase 5 PostgreSQL Role Grants for Supabase `anon` & `authenticated`
-- Required on Supabase projects without default schema-level table grants.
-- Row Level Security (RLS) still strictly governs every row and operation.
-- =============================================================================

grant usage on schema public to anon, authenticated;

-- Public read tables (RLS filters to active/published rows only)
grant select on
  public.restaurants,
  public.restaurant_domains,
  public.menu_categories,
  public.menu_items,
  public.promotions,
  public.homepage_banners,
  public.restaurant_settings
to anon;

-- Authenticated read/write tables (RLS + triggers enforce role & tenant isolation)
grant select, insert, update, delete on
  public.restaurants,
  public.restaurant_domains,
  public.profiles,
  public.restaurant_staff,
  public.menu_categories,
  public.menu_items,
  public.promotions,
  public.coupons,
  public.homepage_banners,
  public.restaurant_settings,
  public.orders,
  public.order_items,
  public.table_reservations,
  public.platform_settings,
  public.admin_audit_logs
to authenticated;

grant usage, select on all sequences in schema public to anon, authenticated;

grant execute on function public.is_super_admin() to anon, authenticated;
grant execute on function public.has_restaurant_role(uuid, public.app_role[]) to anon, authenticated;

-- Reload PostgREST schema cache
notify pgrst, 'reload schema';
