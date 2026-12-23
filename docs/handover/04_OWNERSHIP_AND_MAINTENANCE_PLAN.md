# RestaurantPro — Ownership, Access & Maintenance Plan

---

## 1. Account Ownership & Access Handover Checklist

> **Best Practice:** All business-critical accounts (Domain, Hosting, Supabase, Razorpay) should be owned by the **Restaurant Owner / Authorized Representative** under a business email account, with **Developer/Collaborator access** granted separately. Never share passwords in plain text or chat messages.

| Asset / Platform | Recommended Owner | Developer Access Level | Handover Status |
| :--- | :--- | :--- | :--- |
| **Custom Domain Registrar** | Restaurant Owner | DNS Admin / Collaborator (temporary) | `[ ] Pending` |
| **Vercel Hosting Account** | Restaurant Owner | Team Member / Developer | `[ ] Pending` |
| **GitHub Repository** | Restaurant Owner or Agency Org | Maintainer / Write | `[ ] Pending` |
| **Supabase Project** | Restaurant Owner | Developer / Admin | `[ ] Pending` |
| **Razorpay Merchant Account** | Restaurant Owner (KYC Entity) | Read-Only / Tech Integration | `[ ] Pending` |
| **Restaurant Admin Login (`/admin`)** | Restaurant Owner & Branch Managers | Scoped `restaurant_admin` / `restaurant_manager` | `[ ] Pending` |
| **Database Backups & Recovery Docs** | Restaurant Owner | Stored in Owner-controlled cloud vault | `[ ] Pending` |

### Security Transfer Rules
- Enable **Two-Factor Authentication (2FA)** on Domain Registrar, GitHub, Vercel, Supabase, and Razorpay before launch.
- Remove temporary developer access to financial dashboards (Razorpay KYC/settlements) once integration testing is complete.
- Never store `.env.local` or secret keys inside Google Docs, WhatsApp, or public repositories.

---

## 2. Ongoing Maintenance Plan

### A. Included Routine Maintenance (Standard Care)
- **Bug Fixes:** Investigating and fixing defects in existing Phases 1–13 features (menu, cart, checkout, reservations, admin dashboard).
- **Security & Dependency Updates:** Monthly/quarterly review of `npm audit`, Next.js security patches, and `@supabase/*` updates.
- **Uptime & Payment Monitoring:** Periodic checks of Vercel deployment health, Supabase database health, and Razorpay webhook delivery logs (`200 OK`).
- **Database Backup Verification:** Monthly verification that Supabase automated backups (or scheduled exports) are completing cleanly.
- **Technical Support:** Guidance for restaurant staff on Admin Dashboard operations via agreed support hours.

### B. Menu & Seasonal Updates (Operational)
- **Self-Service (Free anytime by Restaurant Staff):** Adding/editing menu items, changing prices, uploading food photos, toggling availability, creating coupons/banners, updating opening hours, and managing orders/reservations via `/admin`.
- **Managed Content Support (Optional Retainer):** Bulk seasonal menu overhauls, custom festival banner graphic design, or managed campaign setup if the restaurant prefers the agency to perform updates on their behalf.

### C. Paid Additional Work (Out of Scope of Base Maintenance)
Any new feature beyond the delivered scope is quoted and approved separately, such as:
- SMS / WhatsApp Business API automated notifications (`WHATSAPP_API_TOKEN`)
- Third-party delivery fleet integrations (e.g., Dunzo/Porter/Shadowfax)
- Multi-branch POS hardware integration or custom thermal KOT printer drivers
- Custom mobile apps (iOS / Android) or major UI redesigns
- Onboarding additional SaaS restaurant clients beyond the initial branch (if applicable)
