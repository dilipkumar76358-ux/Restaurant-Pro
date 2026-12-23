# RestaurantPro — Technical Documentation

This document provides the technical architecture, deployment, database, payment, and recovery reference for developers and technical maintainers.

---

## 1. Project Architecture

- **Framework:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS v4
- **Backend & Database:** Supabase PostgreSQL, Supabase Auth (`@supabase/ssr`), Supabase Storage (`food-images`, `promo-banners`), Row Level Security (RLS)
- **Payment Gateway:** Razorpay Checkout + REST API v1 (`https://api.razorpay.com/v1`) + HMAC-SHA256 signature & webhook verification
- **Multi-Tenant SaaS Design:** Every restaurant-owned table carries `restaurant_id`. Incoming `Host` headers are resolved in `src/lib/tenant.ts` (custom verified domain → `primary_domain` → subdomain → `NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG`).
- **Key Source Directories:**
  - `src/app/` — App Router pages and API route handlers (`/api/admin/*`, `/api/super-admin/*`, `/api/orders/*`, `/api/payments/razorpay/*`, `/api/reservations/*`)
  - `src/components/` — UI components (`home`, `menu`, `cart`, `orders`, `reservations`, `admin`, `super-admin`, `auth`, `layout`, `ui`)
  - `src/lib/` — Server helpers (`storefront.ts`, `tenant.ts`, `admin-helpers.ts`, `cart.ts`, `order-status.ts`, `reservations.ts`, `razorpay.ts`, `rate-limit.ts`, `seo.ts`, `supabase/*`)
  - `supabase/migrations/` — Sequential additive SQL migrations (`0001` through `0009`)
  - `tests/` — Automated unit tests executed via `npm test` (`node --test tests`)

---

## 2. GitHub Repository & Deployment Workflow

- **Repository Setup:** Initialize and push to a private GitHub repository (`main` production branch).
- **Ignored Files (`.gitignore`):** `.env`, `.env.local`, `.env.*.local`, `.vercel`, `.next/`, `node_modules`, `*.tsbuildinfo`.
- **Pre-Push Verification Commands:**
  ```powershell
  npm test
  npm run typecheck
  npm run lint
  npm run build
  ```

---

## 3. Vercel Deployment Configuration

Configured via [vercel.json](../../vercel.json):
- **Framework Preset:** `nextjs`
- **Root Directory:** `.`
- **Install Command:** `npm ci`
- **Build Command:** `npm run build`
- **Production Branch:** `main`
- **Security Headers:** Configured in `next.config.ts` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`).

---

## 4. Supabase Configuration & Database Structure

### Migrations (Run in Order in Supabase SQL Editor)
1. `0001_schema_and_rls.sql` — Core tables, enums, indexes, triggers, and RLS policies
2. `0002_storage.sql` — `food-images` and `promo-banners` buckets (5 MB max, JPEG/PNG/WebP) + folder-scoped RLS
3. `0003_saas_multi_tenant.sql` — `restaurant_domains`, `platform_settings`, `admin_audit_logs`, tenant triggers
4. `0004_table_grants.sql` — Least-privilege `anon` & `authenticated` table/function grants
5. `0005_security_hardening.sql` — `is_restaurant_active()` public RLS enforcement + `idx_restaurant_staff_rest_active`
6. `0006_check_email_rpc.sql` — `account_exists_by_email` RPC for password reset UX
7. `0007_live_ordering.sql` — Order payment tracking columns, idempotency index, `preview_coupon_discount`, and atomic `place_customer_order` RPC
8. `0008_razorpay_payments.sql` — `order_payments` table + RLS + `create_razorpay_payment_attempt`, `confirm_razorpay_payment`, `record_razorpay_payment_failure` RPCs
9. `0009_table_reservations.sql` — `rejected` status enum, reservation config columns, `get_reservation_slot_availability`, and advisory-locked `create_table_reservation` RPC

### Core Database Tables
- `restaurants`, `restaurant_domains`, `restaurant_settings`, `platform_settings`, `admin_audit_logs`
- `profiles`, `restaurant_staff`
- `menu_categories`, `menu_items`, `promotions`, `coupons`, `homepage_banners`
- `orders`, `order_items`, `order_payments`
- `table_reservations`

### Auth URL Configuration
In **Supabase Dashboard → Authentication → URL Configuration**:
- **Site URL:** `https://<production-domain>`
- **Redirect URLs:** `https://<production-domain>/auth/callback`

---

## 5. Environment Variables Reference

*(Never commit `.env.local` or expose server-only secrets via `NEXT_PUBLIC_`.)*

| Variable | Exposure | Purpose |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SITE_NAME` | Public | Display brand name |
| `NEXT_PUBLIC_SITE_URL` | Public | Canonical URL, sitemap, robots, JSON-LD |
| `NEXT_PUBLIC_BRANCH_CITY` | Public | Branch city label |
| `NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG` | Public | Default tenant slug (`pista-house-kurnool`) |
| `NEXT_PUBLIC_PLATFORM_BASE_DOMAIN` | Public | SaaS subdomain base (`restaurantpro.in`) |
| `NEXT_PUBLIC_SUPABASE_URL` | Public | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public | Supabase `anon` key (protected by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only** | Used only by `/api/payments/razorpay/webhook` |
| `RAZORPAY_KEY_ID` | **Server-Only** | Razorpay Key ID (`rzp_test_...` / `rzp_live_...`) |
| `RAZORPAY_KEY_SECRET` | **Server-Only** | Razorpay secret for order creation & HMAC signature verification |
| `RAZORPAY_WEBHOOK_SECRET` | **Server-Only** | Razorpay webhook `X-Razorpay-Signature` verification |

---

## 6. Razorpay Integration & Webhook Setup

- **Order Creation:** `POST /api/payments/razorpay/create-order` reads the verified DB `orders.total_inr` (`amount = total_inr * 100`), creates a Razorpay Order, and logs an `order_payments` attempt.
- **Client Verification:** `POST /api/payments/razorpay/verify` verifies `HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, RAZORPAY_KEY_SECRET)` using `crypto.timingSafeEqual`, fetches authoritative payment status/amount from `GET /v1/payments/{id}`, and calls `confirm_razorpay_payment`.
- **Webhook Endpoint:** `https://<production-domain>/api/payments/razorpay/webhook`
  - Events: `payment.captured`, `payment.failed`, `refund.processed`
  - Verifies `X-Razorpay-Signature` against the raw request body using `RAZORPAY_WEBHOOK_SECRET`.
  - Updates `order_payments` and `orders` idempotently using `SUPABASE_SERVICE_ROLE_KEY`.

---

## 7. Backup & Recovery Procedures

1. **Database Backups:** Enable **Supabase Automated Daily Backups** (or schedule periodic `pg_dump` exports stored securely outside the web root).
2. **Storage Backups:** Dish and banner assets live in Supabase Storage (`food-images`, `promo-banners`); seed assets remain versioned in `public/images/menu/`.
3. **Code Rollback:** Vercel preserves immutable deployment snapshots — roll back to any previous healthy deployment in one click from **Vercel Dashboard → Deployments**.
4. **Incident Recovery:** If a secret key is suspected compromised, immediately rotate the key in Supabase/Razorpay Dashboard, update Vercel Environment Variables, and redeploy.
