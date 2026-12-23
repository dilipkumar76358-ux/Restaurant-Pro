# Supabase Setup Guide — RestaurantPro (Phase 4)

No Supabase credentials are committed or invented in this repository. Follow these steps to connect your real Supabase project to **Pista House Kurnool (RestaurantPro)**.

## 1. Create a Supabase Project

1. Sign in at [supabase.com](https://supabase.com) and create a new PostgreSQL project (choose **South Asia / Mumbai `ap-south-1`** for lowest latency in Andhra Pradesh).
2. Wait until the project finishes provisioning.

## 2. Configure Environment Variables

Copy `.env.example` to `.env.local` in the project root:

```powershell
Copy-Item .env.example .env.local
```

Open **Supabase Dashboard → Project Settings → API** and fill in:

```env
NEXT_PUBLIC_SITE_NAME="Pista House Kurnool"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
NEXT_PUBLIC_BRANCH_CITY="Kurnool, Andhra Pradesh"
NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG="pista-house-kurnool"

NEXT_PUBLIC_SUPABASE_URL="https://YOUR-PROJECT-REF.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="YOUR-ANON-PUBLIC-KEY"

# Server-only secret (NEVER expose in client code or commit to Git)
SUPABASE_SERVICE_ROLE_KEY=""
```

> **Security Rule:** `.env.local` is already listed in `.gitignore`. Never commit secrets or prefix `SUPABASE_SERVICE_ROLE_KEY` with `NEXT_PUBLIC_`.

## 3. Run Database Migrations

Open **Supabase Dashboard → SQL Editor** and run these files **in order**:

1. `supabase/migrations/0001_schema_and_rls.sql`
   Creates all 12 multi-restaurant tables, enums, indexes, `updated_at` triggers, safe customer signup trigger, anti-privilege-escalation trigger, security helper functions, and strict **Row Level Security (RLS)** policies.
2. `supabase/migrations/0002_storage.sql`
   Creates public-read Storage buckets `food-images` and `promo-banners` (5 MB max, JPEG/PNG/WebP only) with folder-scoped `<restaurant_id>/...` write policies restricted to authorized restaurant staff.
3. `supabase/migrations/0003_saas_multi_tenant.sql`
   Adds multi-tenant SaaS columns, `restaurant_domains`, `platform_settings`, `admin_audit_logs`, and cross-tenant integrity triggers.
4. `supabase/migrations/0004_table_grants.sql`
   Grants least-privilege PostgreSQL `anon` and `authenticated` table/sequence/function permissions so RLS policies can evaluate cleanly.
5. `supabase/migrations/0005_security_hardening.sql`
   Adds `idx_restaurant_staff_rest_active` and tightens public `SELECT` RLS policies so suspended/onboarding restaurants cannot be read via `anon` REST queries.
6. `supabase/seed.sql` *(optional demonstration seed)*
   Seeds the `pista-house-kurnool` restaurant row, default settings, 7 categories, and the 21 demonstration menu items referencing existing `/images/menu/*` assets.

## 4. Configure Auth Redirect URLs

In **Supabase Dashboard → Authentication → URL Configuration**:

- **Site URL:** `http://localhost:3000`
- **Redirect URLs:** add `http://localhost:3000/auth/callback` (and your production domain callback URL later).

## 5. Create & Promote Your First Admin Account

Public registration (`/register`) **always creates a standard `customer` account** and can **never** grant admin privileges.

1. Start the app (`npm run dev`), visit `/register`, and sign up with your own email address. Confirm your email if email confirmation is enabled.
2. In **Supabase Dashboard → SQL Editor**, promote your account manually:

   - **Option A — Platform Super Admin** (can manage all restaurants):
     ```sql
     update public.profiles
     set is_super_admin = true
     where email = 'you@example.com';
     ```

   - **Option B — Restaurant Admin** (scoped strictly to Pista House Kurnool):
     ```sql
     insert into public.restaurant_staff (restaurant_id, user_id, role, is_active)
     select r.id, u.id, 'restaurant_admin', true
     from public.restaurants r
     join auth.users u on u.email = 'manager@example.com'
     where r.slug = 'pista-house-kurnool'
     on conflict (restaurant_id, user_id)
     do update set role = excluded.role, is_active = true;
     ```

   - Other supported staff roles in `public.restaurant_staff`: `'restaurant_manager'`, `'kitchen_staff'`.

3. Sign in at `/login?next=/admin` to open the live Admin Dashboard!

## 6. Restart Next.js

After creating or editing `.env.local`, restart `npm run dev` so Next.js picks up the new environment variables.

## Database Tables Overview

All restaurant-owned records reference `restaurant_id` for multi-restaurant readiness:

| Table | Purpose |
| :--- | :--- |
| `restaurants` | Tenant root record (`pista-house-kurnool`) |
| `profiles` | Customer/user profiles (`is_super_admin` locked by trigger) |
| `restaurant_staff` | Scoped staff assignments (`restaurant_admin`, `restaurant_manager`, `kitchen_staff`) |
| `menu_categories` | Ordered food categories |
| `menu_items` | Dishes with `is_published`, `is_active`, `availability`, price INR, and Storage image URL |
| `promotions` | Festival offers with percentage/fixed discounts and date windows |
| `coupons` | Coupon codes (staff-managed; not publicly dumped) |
| `homepage_banners` | Promotional homepage banners |
| `restaurant_settings` | Contact info, opening hours, delivery/takeaway toggles, announcement bar |
| `orders` | Ready for future live order persistence |
| `order_items` | Line-item snapshots for future orders |
| `table_reservations` | Ready for future table reservation persistence |

## Important Phase 4 Scope Notice

- **Payments are NOT enabled yet.**
- **Checkout remains demo-only** (`/checkout` validates against `/api/orders/validate` without transmitting orders to Pista House).
- When Supabase credentials are absent, `/menu` safely falls back to the Phase 2 demonstration menu and `/admin` & `/account` display setup instructions.
