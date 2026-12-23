# RestaurantPro — Restaurant Owner Guide

This guide explains how **RestaurantPro** works from a business owner's perspective for **Pista House, Kurnool**.

---

## 1. Website Access (Customer Storefront)

Your public website is accessible 24/7 on mobile phones, tablets, and desktop computers:
- **Homepage (`/`):** Restaurant introduction, signature dishes, active offers/banners, and location details.
- **Menu (`/menu`):** Full categorized menu with Vegetarian/Non-Vegetarian filters, search bar, dish details, and **Add to Cart**.
- **Shopping Cart (`/cart`) & Checkout (`/checkout`):** Customers choose **Delivery** or **Takeaway**, apply coupon codes, and choose **Pay Online (Razorpay)** or **Cash on Delivery**.
- **My Orders (`/orders`):** Signed-in customers can view past orders and track live preparation status.
- **Book a Table (`/reservations`):** Guests pick a date, available IST time slot, and party size to request a table booking.

---

## 2. Admin Access & Staff Roles

Your team signs in through `/login?next=/admin`. RestaurantPro separates permissions so staff only see what they need:
- **Restaurant Admin (Owner / General Manager):** Full control over menu, prices, images, offers, coupons, banners, orders, reservations, and restaurant settings.
- **Restaurant Manager:** Can manage menu items, offers, coupons, banners, orders, and reservations (cannot alter core branch settings or delete menu items).
- **Kitchen Staff:** Can view incoming orders, update order preparation status (`Preparing` → `Ready`), and mark dishes `Unavailable` / `Available` without changing prices.

> **Security Rule:** Public customer registration (`/register`) can **never** create an admin account. Only you or the Platform Administrator can assign staff roles.

---

## 3. Customer Ordering Workflow

1. A customer browses `/menu` and adds dishes to their cart.
2. At `/checkout`, the customer signs in, enters their name, mobile number, and delivery address (if Delivery is selected), and optionally applies a coupon code.
3. Our server automatically verifies that:
   - Every dish is published and available.
   - Prices, delivery fees, and coupon discounts match your database (customers cannot alter prices).
4. Once placed, the order appears immediately in your **Admin Dashboard → Orders** tab.
5. As your staff updates the order (**Pending → Accepted → Preparing → Ready → Completed**), the customer sees live updates on their `/orders/[id]` page.

---

## 4. Payment Workflow (Online & Cash on Delivery)

- **Online Payments (Razorpay):**
  - Supports **UPI**, **Debit/Credit Cards**, **Net Banking**, and **Wallets**.
  - When a customer pays online, our server verifies the cryptographic Razorpay signature and exact payment amount before marking the order **Paid**.
  - If a payment fails or is cancelled, no duplicate order is created and the customer can click **Retry Online Payment**.
  - Razorpay webhooks provide a second server-to-server backup confirmation if the customer closes their browser right after paying.
- **Cash on Delivery / Counter:**
  - Orders are saved as **Unpaid** (`Pay at Delivery / Counter`).
  - **Collected Revenue** on your dashboard only counts verified **Paid** online orders so unpaid orders never inflate your revenue report.

---

## 5. Table Reservation Workflow

1. Guests visit `/reservations` and select a date and number of guests.
2. Only future time slots in **IST (`Asia/Kolkata`)** with open capacity are selectable; full or past slots are automatically disabled.
3. Upon submitting, the guest receives a unique reference number (e.g., `RES-4A8F12C0`) with status **Pending**.
4. Your front-desk manager sees the request in **Admin Dashboard → Reservations** and clicks **Confirm** or **Reject**.
5. Signed-in guests can view their reservation status or cancel upcoming bookings online.

---

## 6. Updating Restaurant Information

Whenever your holiday hours, delivery fee, phone number, or festival announcement changes:
1. Open **Admin Dashboard → Restaurant Settings**.
2. Update the fields and click **Save Settings**.
3. The public website updates right away—no developer needed.

---

## 7. Daily Operations Checklist for Your Team

- **Opening:** Check `/admin → Orders` and `/admin → Reservations` for overnight/morning bookings; verify all dishes in **Menu Management** match today's kitchen availability.
- **During Service:** Accept incoming orders promptly, advance kitchen statuses, and confirm/reject table reservations.
- **Closing:** Mark completed orders/reservations as **Completed** and review the **Collected Revenue** card alongside your Razorpay Dashboard settlement report.
