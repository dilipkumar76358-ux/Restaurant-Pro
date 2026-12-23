# RestaurantPro — Editable Commercial Templates

> **Note:** All fields in `[BRACKETS]` are editable placeholders. Do not treat these templates as signed agreements or approved financial commitments until completed and signed by both parties.

---

## Template 1: Website Proposal

**Prepared For:** `[Restaurant Name / Client Representative]`  
**Location:** `[City, State]`  
**Prepared By:** `[Your Name / Agency Name]`  
**Date:** `[YYYY-MM-DD]`  
**Proposal Valid Until:** `[YYYY-MM-DD]`

### 1. Executive Summary
This proposal outlines the delivery of **RestaurantPro**, a custom-branded restaurant web platform designed for `[Restaurant Name]`. It enables customers to browse a live digital menu, place delivery or takeaway orders, pay securely online via Razorpay (UPI, Cards, Net Banking) or Cash on Delivery, and book dining tables online—all managed by restaurant staff from a secure Admin Dashboard.

### 2. Core Objectives
- Present `[Restaurant Name]`'s brand heritage with a mobile-responsive, fast-loading storefront.
- Eliminate third-party aggregator commissions on direct website orders.
- Give restaurant staff real-time control over dishes, prices, availability, offers, orders, and table reservations.

---

## Template 2: Delivered Feature List

### Customer Storefront
- Branded homepage with announcements, promotional banners, and restaurant hours/location
- Interactive 7-category menu with search, Veg/Non-Veg filter, dish details modal, and local/cloud food photos
- Persistent shopping cart with Delivery/Takeaway selection and coupon code discount support
- Secure checkout with Razorpay (UPI, Cards, Net Banking, Wallets) and Cash on Delivery
- Customer registration, login, password reset, profile page, and live order tracking (`/orders/[id]`)
- Online table reservation system with `Asia/Kolkata` slot availability, capacity limits, and self-cancellation
- SEO setup (`sitemap.xml`, `robots.txt`, Open Graph, canonical URLs, Restaurant JSON-LD)

### Restaurant Admin & SaaS Platform
- Role-based Admin Dashboard (`/admin`) for `Restaurant Admin`, `Restaurant Manager`, and `Kitchen Staff`
- Menu, category, pricing, image upload, offer, coupon, banner, and restaurant settings management
- Live Order Management with status workflow, payment records, and paid-only revenue reporting
- Table Reservation Management (search, date/status filters, confirm/reject/edit/complete)
- Multi-Tenant SaaS Super Admin Console (`/super-admin`) with Row Level Security (RLS) isolation

---

## Template 3: Project Quotation (Editable)

| Item / Milestone | Description | Amount (`[INR]`) |
| :--- | :--- | :--- |
| **1. Branded Storefront & Interactive Menu** | Homepage, 7-category menu, search/filters, responsive UI | `[₹ Amount]` |
| **2. Live Ordering, Cart & Checkout** | Cart persistence, server-validated checkout, order tracking | `[₹ Amount]` |
| **3. Razorpay Payment Integration** | Server-side signature & webhook verification, admin payment records | `[₹ Amount]` |
| **4. Online Table Reservations** | Live IST slot capacity, anti-overbooking RPC, admin manager | `[₹ Amount]` |
| **5. Admin CMS, Multi-Tenant Security & SEO** | Staff RBAC, Supabase RLS, SEO metadata, deployment prep | `[₹ Amount]` |
| **Third-Party Costs (Direct to Client)** | Domain registration, Vercel/Supabase plans (if upgraded), Razorpay MDR fees | `Paid directly by Client` |
| **Total Project Investment** | *(Excluding applicable GST if any)* | **`[₹ Total Amount]`** |

---

## Template 4: Payment Schedule (Editable)

| Milestone | Percentage | Trigger | Amount (`[INR]`) |
| :--- | :--- | :--- | :--- |
| **1. Project Kickoff / Deposit** | `[40%]` | Upon written proposal approval | `[₹ Amount]` |
| **2. Staging / UAT Review** | `[40%]` | Upon delivery on staging URL for client testing | `[₹ Amount]` |
| **3. Production Launch & Handover** | `[20%]` | Upon custom domain launch & handover sign-off | `[₹ Amount]` |

---

## Template 5: Maintenance Agreement (Editable)

**Parties:** `[Client Legal Name]` ("Client") and `[Developer / Agency Name]` ("Provider")  
**Effective Date:** `[YYYY-MM-DD]`  
**Monthly / Annual Retainer:** `[₹ Amount / month]` (Optional)

1. **Included Services:** Bug fixes in delivered modules, dependency/security patches, uptime & webhook checks, database backup verification, and `[X]` hours/month of staff support.
2. **Exclusions (Billed Separately):** New feature modules, third-party API costs (WhatsApp/SMS/hosting), major redesigns, or external POS hardware integrations.
3. **Response Targets:** Critical outage response within `[4 business hours]`; routine requests within `[1–2 business days]`.
4. **Termination:** Either party may terminate with `[30 days]` written notice.

---

## Template 6: Client Handover Checklist

- [ ] Custom domain ownership verified in Client's registrar account (`[Domain Name]`)
- [ ] Vercel hosting access & production URL verified (`[https://...]`)
- [ ] Private GitHub repository access transferred/confirmed (`[Repo URL]`)
- [ ] Supabase project ownership/access confirmed (`[Project Ref]`)
- [ ] Razorpay merchant account KYC & webhook verified (`[Test / Live Mode]`)
- [ ] Restaurant Admin login tested by Client representative (`/login?next=/admin`)
- [ ] Official menu prices, phone, address, and opening hours updated in `/admin`
- [ ] Customer ordering, payment, and reservation flows tested end-to-end
- [ ] Handover documentation (`docs/handover/`) delivered to Client

**Client Representative Name:** `[____________________]`  
**Signature & Date:** `[____________________]`

**Developer / Provider Name:** `[____________________]`  
**Signature & Date:** `[____________________]`
