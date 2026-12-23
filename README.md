# RestaurantPro — Pista House Kurnool (Phases 1–6)

Multi-restaurant SaaS web platform for **Pista House** (Kurnool, Andhra Pradesh, India) and future client restaurants, built with **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, and **Supabase** (PostgreSQL, Auth, Storage, and Row Level Security).

> **Current Scope Notice:**
> - **Phases 1–6** are complete: brand storefront, interactive 7-category menu, persistent cart & demo checkout validation, Supabase Auth & RBAC, dynamic Restaurant Admin CMS, multi-tenant Super Admin Console, and Phase 6 RLS/API security hardening.
> - **Not yet enabled:** Live payment processing, real restaurant order transmission, and live table reservation submission remain disabled/demo-only until the next phase.

## Tech Stack

- **Framework:** Next.js 15 (App Router, Turbopack in dev)
- **UI & Styling:** React 19, TypeScript (strict), Tailwind CSS v4, Lucide React
- **Fonts:** `Cormorant Garamond` & `Plus Jakarta Sans` via `next/font/google`
- **Backend / Database:** Supabase PostgreSQL + `@supabase/ssr` Auth + Supabase Storage (`food-images`, `promo-banners`)

## Key Routes

| Route | Purpose | Access |
| :--- | :--- | :--- |
| `/` | Pista House Kurnool homepage + live announcements/banners | Public |
| `/menu` | Live Supabase menu (or demo fallback) with search, filters & details modal | Public |
| `/cart` & `/checkout` | Persistent `localStorage` cart + server-validated **demo** checkout | Public |
| `/order-online` | Demo ordering overview | Public |
| `/reservations` | Table reservation preview (not live yet) | Public |
| `/login` & `/register` | Customer authentication (`register` creates `customer` role only) | Public |
| `/account` | Protected customer profile page | Authenticated |
| `/admin` | Tenant-scoped Restaurant Admin CMS (menu, uploads, offers, coupons, banners, settings) | Staff / Admin |
| `/super-admin` | Multi-tenant SaaS console (restaurants, roles, platform settings, audit logs) | Super Admin only |

## Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` → `.env.local` and follow [SUPABASE_SETUP.md](SUPABASE_SETUP.md). Never commit `.env.local`.

3. **Run database migrations in Supabase SQL Editor (in order):**
   1. `supabase/migrations/0001_schema_and_rls.sql`
   2. `supabase/migrations/0002_storage.sql`
   3. `supabase/migrations/0003_saas_multi_tenant.sql`
   4. `supabase/migrations/0004_table_grants.sql`
   5. `supabase/migrations/0005_security_hardening.sql`
   6. `supabase/seed.sql` *(optional demonstration seed)*

4. **Run locally & verify:**
   ```bash
   npm run dev
   npm run typecheck
   npm run lint
   npm run build
   ```

## Documentation

- [SUPABASE_SETUP.md](SUPABASE_SETUP.md) — Environment setup, migrations, auth callbacks, and admin promotion
- [MULTI_TENANT_GUIDE.md](MULTI_TENANT_GUIDE.md) — SaaS onboarding, role management, tenant suspension, domain routing, and RLS isolation testing
