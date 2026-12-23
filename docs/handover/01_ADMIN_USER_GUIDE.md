# RestaurantPro — Admin User Guide (For Restaurant Staff)

Welcome to the **RestaurantPro Admin Dashboard** for **Pista House, Kurnool**.  
This guide is written for restaurant managers, cashiers, and kitchen staff. No coding or technical knowledge is needed.

---

## 1. How to Log Into the Admin Dashboard

1. Open your browser and go to your website's admin login link:  
   `https://<your-website-domain>/login?next=/admin`
2. Enter your **registered email address** and **password**, then click **Sign In**.
3. You will be taken directly to the **Admin Dashboard** (`/admin`).
4. When finished on a shared computer, always click **Sign Out** in the top-right corner of the dashboard.

> **Note:** Only accounts authorized by the Restaurant Owner or Platform Administrator can open `/admin`. Regular customer accounts cannot access admin tools.

---

## 2. Dashboard Tabs Overview

Inside `/admin`, you will see up to 5 tabs (depending on your staff role):
- **Orders** — View incoming food orders, payment status, and update order progress.
- **Reservations** — View, confirm, reject, edit, or complete table bookings.
- **Menu Management** — Add dishes, edit prices, upload photos, and mark items sold out.
- **Offers, Coupons & Banners** — Create festival offers, discount coupon codes, and homepage banners.
- **Restaurant Settings** — Update restaurant name, phone, address, opening hours, delivery fee, and announcement bar.

---

## 3. How to Add Menu Items

1. Open the **Menu Management** tab.
2. Click **Add Menu Item** (or fill in the New Dish form).
3. Enter:
   - **Dish Name** (e.g., *Zafrani Mutton Dum Biryani*)
   - **Category** (choose from Biryani, Starters, Kebabs, Curries, Indian Breads, Desserts, Beverages)
   - **Short Description** (shown on the menu card)
   - **Price in INR** (numbers only, e.g., `440`)
   - **Dietary Type** (`Veg` or `Non-Veg`)
   - **Availability** (`Available`, `Limited`, or `Unavailable`)
4. Upload a food photo (see Section 5 below).
5. Ensure **Published** and **Active** are turned on so customers can see it.
6. Click **Save**. The new dish appears on `/menu` immediately.

---

## 4. How to Edit Food Prices

1. Go to **Menu Management**.
2. Find the dish you want to update and click **Edit**.
3. Change the **Price (INR)** field.
4. Click **Save**.
5. Existing past orders keep the old price they were purchased at; new orders use the updated price automatically.

---

## 5. How to Upload Food Images

1. When adding or editing a menu item, click **Upload Image**.
2. Choose a clear **JPEG, PNG, or WebP** photo from your computer or phone (maximum size: **5 MB**).
3. Wait a moment for the upload confirmation, then click **Save** on the dish.

> **Tip:** Landscape or 4:3 photos look cleanest on menu cards.

---

## 6. How to Manage Categories

- Menu categories (Biryani, Starters, Kebabs, Curries, Indian Breads, Desserts, Beverages) organize the customer menu and filter tabs.
- When adding or editing a dish, select the matching **Category** from the dropdown so customers can filter it properly.
- To add or reorder categories across a branch, contact your Platform Administrator or use the category list configured for your restaurant.

---

## 7. How to Update Food Availability (Sold Out / Available)

1. Open **Menu Management**.
2. Find the dish (for example, if Mutton Haleem sells out for the evening).
3. Change **Availability** to:
   - **Available** — Customers can order normally.
   - **Limited** — Shows a *Limited* badge; customers can still order.
   - **Unavailable** — Customers cannot add the dish to their cart or check out with it.
4. To completely hide a seasonal dish from the menu, turn **Published** off.

*(Kitchen Staff accounts can update Availability without accidentally changing prices or deleting items.)*

---

## 8. How to Publish Offers & Homepage Banners

### Festival / Special Offers
1. Open the **Offers, Coupons & Banners** tab.
2. Under **Promotions / Offers**, enter:
   - **Title** (e.g., *Weekend Biryani Feast*)
   - **Badge Label** (e.g., *Chef's Special* or *15% Off*)
   - **Description**
   - **Discount Type & Value** (Percentage or Fixed INR)
   - **Start & End Dates** (optional)
3. Keep **Active** checked and click **Create Offer**.

### Homepage Promotional Banners
1. In **Offers, Coupons & Banners**, scroll to **Homepage Banners**.
2. Enter the banner **Title**, **Subtitle**, **Button Text** (e.g., *Explore Menu*), and **Link** (e.g., `/menu`).
3. Optionally upload a banner image (JPEG/PNG/WebP, max 5 MB) and click **Save**.

---

## 9. How to Create Discount Coupons

1. Open **Offers, Coupons & Banners** → **Coupons**.
2. Click **Create Coupon** and fill in:
   - **Coupon Code** (uppercase letters/numbers, e.g., `PISTA10`)
   - **Discount Type** (`Percentage` or `Fixed Amount`) and **Value**
   - **Minimum Order Amount (INR)** (e.g., `500`)
   - **Maximum Discount (INR)** (useful for percentage coupons)
   - **Usage Limit** (leave blank for unlimited, or enter a number like `100`)
   - **Start / Expiry Dates**
3. Toggle **Active** on/off anytime to enable or pause a coupon.

---

## 10. How to Manage Customer Orders

1. Open the **Orders** tab.
2. At the top, you will see live summary cards: **Total Orders**, **Pending**, **Completed**, **Cancelled**, and **Collected Revenue (Paid orders only)**.
3. Use the status tabs (**All**, **Pending**, **Accepted**, **Preparing**, **Ready**, **Completed**, **Cancelled**) to filter orders.
4. Move each order through its normal kitchen lifecycle:
   - New order arrives as **Pending** → click **Accept**
   - When the kitchen starts cooking → click **Mark Preparing**
   - When packed for delivery or pickup → click **Mark Ready**
   - After handed over to rider/customer → click **Mark Completed**
   - If you must decline an order → click **Cancel** (you can enter an optional reason shown to the customer).

---

## 11. How to Check Payment Records

1. In the **Orders** tab, use the **Payment** filter pills: **All Payments**, **Paid**, **Unpaid / COD**, or **Failed**.
2. Each order card displays:
   - **Payment Status** (`Paid`, `Unpaid`, `Payment Pending`, `Payment Failed`, or `Refunded`)
   - **Payment Method** (`UPI`, `Debit / Credit Card`, `Net Banking`, `Cash on Delivery / Counter`)
   - **Transaction ID** (`pay_...`) and **Razorpay Order ID** (`order_...`) for online payments
   - **Failure Reason** if an online payment did not go through
3. Only **Paid** orders are counted in **Collected Revenue**.

---

## 12. How to Manage Table Reservations

1. Open the **Reservations** tab.
2. Search by **Reference (`RES-...`)**, **Guest Name**, **Mobile**, or **Email**, or filter by **Date** and **Status**.
3. For **Pending** requests:
   - Click **Confirm** to approve the table booking.
   - Click **Reject** (with an optional reason) if you cannot accommodate the request.
4. Click **Edit Details** on any booking to adjust the **Date**, **Time Slot**, **Guest Count**, **Seating / Table Note**, or **Notes**, then click **Save Changes**.
5. After guests finish dining, click **Complete** (or **Cancel** if they call to cancel).

---

## 13. How to Update Restaurant Details & Settings

1. Open **Restaurant Settings** (available to `Restaurant Admin`).
2. Here you can update:
   - **Display Name** & **Tagline**
   - **Phone Number**, **Email**, and **Street Address**
   - **Opening Hours**
   - **Delivery Enabled** / **Takeaway Enabled** toggles and **Delivery Fee (INR)**
   - **Announcement Bar Text** & **Active** toggle (appears at the top of the public website)
3. Click **Save Settings** to publish your changes immediately.
