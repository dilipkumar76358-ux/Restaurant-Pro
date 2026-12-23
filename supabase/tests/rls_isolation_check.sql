-- =============================================================================
-- RestaurantPro — Cross-Tenant RLS Isolation Verification Script
-- Run inside Supabase SQL Editor AFTER creating two test restaurants and two
-- test restaurant_admin users. Do NOT run against production data carelessly.
-- =============================================================================

-- 1. Confirm RLS is enabled on every public table
select schemaname, tablename, rowsecurity
from pg_tables
where schemaname = 'public'
order by tablename;

-- 2. Inspect all RLS policies
select tablename, policyname, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 3. Verify no menu_item points to a category from a different restaurant
select mi.id, mi.name, mi.restaurant_id as item_restaurant, mc.restaurant_id as cat_restaurant
from public.menu_items mi
join public.menu_categories mc on mc.id = mi.category_id
where mi.restaurant_id <> mc.restaurant_id;
-- Expected: 0 rows

-- 4. Verify no order_item belongs to a different restaurant than its parent order
select oi.id, oi.restaurant_id as item_restaurant, o.restaurant_id as order_restaurant
from public.order_items oi
join public.orders o on o.id = oi.order_id
where oi.restaurant_id <> o.restaurant_id;
-- Expected: 0 rows

-- 5. Verify restaurant counts and status distribution
select status, count(*) as total
from public.restaurants
group by status
order by status;
