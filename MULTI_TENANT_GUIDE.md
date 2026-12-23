# Multi-Restaurant SaaS Operations Guide — RestaurantPro (Phase 5)

This guide explains how to operate **RestaurantPro** as a multi-tenant SaaS platform serving **Pista House Kurnool** and additional client restaurants from one codebase and one Supabase PostgreSQL database.

## 1. Run Migrations in Order

Inside **Supabase Dashboard → SQL Editor**, execute:

1. `supabase/migrations/0001_schema_and_rls.sql` (Phase 4 core tables, enums, signup & privilege-escalation triggers, RLS)
2. `supabase/migrations/0002_storage.sql` (Phase 4 Storage buckets `food-images` & `promo-banners` with `<restaurant_id>/` RLS)
3. `supabase/migrations/0003_saas_multi_tenant.sql` (Phase 5 SaaS columns, `restaurant_domains`, `platform_settings`, `admin_audit_logs`, cross-tenant integrity triggers, tightened kitchen/public RLS)
4. `supabase/migrations/0004_table_grants.sql` (Explicit `anon` & `authenticated` PostgreSQL table/function grants required for RLS evaluation)
5. `supabase/migrations/0005_security_hardening.sql` (Phase 6 `is_restaurant_active()` public RLS enforcement + `idx_restaurant_staff_rest_active`)
6. `supabase/seed.sql` (preserves/seeds `pista-house-kurnool` and its 21 demonstration menu items)

## 2. Create Your Platform Super Admin (One-Time Manual Step)

`platform_super_admin` can **never** be obtained through `/register` or any UI form.

1. Register your own account at `/register` and confirm your email.
2. Run in **Supabase SQL Editor**:
   ```sql
   update public.profiles
   set is_super_admin = true
   where email = 'your-email@example.com';
   ```
3. Sign in at `/login?next=/super-admin` to open the **Platform Super Admin** console.

## 3. Add a New Restaurant Client

1. Sign in as **Platform Super Admin** and go to `/super-admin`.
2. In the **Restaurants** tab, click **Add Restaurant**.
3. Enter:
   - **Name** (e.g. `Spice Heritage`)
   - **Slug** (auto-generated if blank, e.g. `spice-heritage`)
   - **City** & **State**
   - **Subdomain** (e.g. `spice-heritage` → future `spice-heritage.restaurantpro.in`)
   - **Custom domain** *(optional, unverified until DNS is configured)*
   - **Plan tier** (`starter`, `standard`, `enterprise`)
   - **Status** (`onboarding` or `active`)
4. Clicking **Create Restaurant** automatically provisions:
   - `public.restaurants` row (unique `restaurant_id`)
   - Default `public.restaurant_settings` row
   - 7 starter `public.menu_categories` rows
   - Optional unverified `public.restaurant_domains` entry
   - Append-only `admin_audit_logs` record

## 4. Create a Restaurant Administrator Account & Assign Permissions

1. Ask the client restaurant owner/manager to register a normal customer account at `/register`.
2. As **Platform Super Admin**, open `/super-admin` → **Administrators & Roles**.
3. Enter their registered email, choose their assigned restaurant, select a role:
   - `restaurant_admin` — full menu/offer/banner/settings control for **their restaurant only**
   - `restaurant_manager` — edit menu, offers, coupons, banners (cannot delete items or change branch settings)
   - `kitchen_staff` — can update **only** `availability` on menu items (enforced by API **and** DB trigger `trg_menu_items_kitchen_guard`)
4. Click **Assign Role**.
5. They sign in at `/login?next=/admin` and are strictly scoped to their assigned restaurant.

## 5. Activate or Suspend a Restaurant

1. Open `/super-admin` → **Restaurants**.
2. Click the **Pause (Suspend)** or **Play (Activate)** button on any restaurant row.
3. Suspending sets `status = 'suspended'` and `is_active = false` (synchronized by trigger `trg_restaurants_sync_active`).
   - Public storefront hides the suspended restaurant's menu and returns a temporary suspension notice.
   - Assigned staff see a suspension warning banner inside `/admin`.
   - Event is recorded in `admin_audit_logs`.

## 6. Domain & Subdomain Routing Preparation

Restaurant identification (`src/lib/tenant.ts`) resolves incoming `Host` headers in priority order:

1. Exact verified custom domain in `public.restaurant_domains` (`is_verified = true`)
2. Exact `restaurants.primary_domain`
3. Subdomain matching `NEXT_PUBLIC_PLATFORM_BASE_DOMAIN` (e.g. `pista-house.restaurantpro.in` → `pista-house`)
4. Default slug fallback `NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG` (`pista-house-kurnool`) for local development (`localhost:3000`)

> **Note:** No domain or DNS wildcard record is purchased or assumed configured yet. When you later buy a domain (e.g. `restaurantpro.in`), set `NEXT_PUBLIC_PLATFORM_BASE_DOMAIN`, add wildcard DNS (`*.restaurantpro.in`) pointing to your host, and verify custom hostnames in `public.restaurant_domains`.

## 7. Verify Cross-Tenant Data Isolation

1. Run `supabase/tests/rls_isolation_check.sql` inside **Supabase SQL Editor** to confirm:
   - `rowsecurity = true` on all public tables
   - Active RLS policies match expectations
   - `0` menu items link to a category from a different restaurant
   - `0` order items link to an order from a different restaurant
2. **Manual API Cross-Tenant Test:**
   - Sign in as Restaurant B's `restaurant_admin`.
   - Attempt to call `GET /api/admin/menu-items?restaurantId=<PISTA_HOUSE_UUID>` → must return **`HTTP 403 Forbidden`**.
   - Attempt to call `GET /api/super-admin/restaurants` → must return **`HTTP 403 Forbidden`**.
   - Attempt to visit `/super-admin` → displays **Super Admin Access Required**.
   - Attempt to visit `/admin?restaurant=pista-house-kurnool` → ignores unauthorized slug and loads **only** Restaurant B.
   - Sign in as `kitchen_staff` and attempt to `PATCH /api/admin/menu-items/<id>` with `{ price_inr: 1 }` → price change is ignored at the API layer AND blocked by DB trigger `trg_menu_items_kitchen_guard`.
