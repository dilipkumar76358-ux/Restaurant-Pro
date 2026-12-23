"use client";

import { useMemo, useState } from "react";
import { Download, Search, TrendingUp, Users } from "lucide-react";
import type { OrderRecord } from "@/types/database";
import { formatCurrencyINR } from "@/lib/utils";

interface AdminReportsCustomersProps {
  orders: OrderRecord[];
}

export function AdminReportsCustomers({ orders }: AdminReportsCustomersProps) {
  const [customerSearch, setCustomerSearch] = useState("");

  const metrics = useMemo(() => {
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const sevenDaysMs = 7 * oneDayMs;
    const thirtyDaysMs = 30 * oneDayMs;

    const todayStr = new Date().toLocaleDateString("en-CA", {
      timeZone: "Asia/Kolkata",
    });

    let todaysOrders = 0;
    let dailyPaidInr = 0;
    let weeklyPaidInr = 0;
    let monthlyPaidInr = 0;

    const dishStats = new Map<
      string,
      { name: string; quantity: number; revenueInr: number }
    >();

    const customerMap = new Map<
      string,
      {
        name: string;
        mobile: string;
        orderCount: number;
        paidTotalInr: number;
        lastOrderAt: string;
      }
    >();

    for (const order of orders) {
      const orderTime = new Date(order.created_at).getTime();
      const orderIstDate = new Date(order.created_at).toLocaleDateString(
        "en-CA",
        { timeZone: "Asia/Kolkata" }
      );

      if (orderIstDate === todayStr) {
        todaysOrders += 1;
      }

      const isPaid = order.payment_status === "paid";
      const paidVal = isPaid
        ? order.paid_amount_inr > 0
          ? order.paid_amount_inr
          : order.total_inr
        : 0;

      if (isPaid) {
        if (orderIstDate === todayStr) dailyPaidInr += paidVal;
        if (now - orderTime <= sevenDaysMs) weeklyPaidInr += paidVal;
        if (now - orderTime <= thirtyDaysMs) monthlyPaidInr += paidVal;
      }

      if (order.status !== "cancelled") {
        for (const item of order.order_items ?? []) {
          const prev = dishStats.get(item.item_name_snapshot) ?? {
            name: item.item_name_snapshot,
            quantity: 0,
            revenueInr: 0,
          };
          prev.quantity += item.quantity;
          prev.revenueInr += item.line_total_inr;
          dishStats.set(item.item_name_snapshot, prev);
        }
      }

      const custKey = order.customer_mobile || order.customer_name;
      const existingCust = customerMap.get(custKey);
      if (!existingCust) {
        customerMap.set(custKey, {
          name: order.customer_name,
          mobile: order.customer_mobile,
          orderCount: 1,
          paidTotalInr: paidVal,
          lastOrderAt: order.created_at,
        });
      } else {
        existingCust.orderCount += 1;
        existingCust.paidTotalInr += paidVal;
        if (order.created_at > existingCust.lastOrderAt) {
          existingCust.lastOrderAt = order.created_at;
        }
      }
    }

    const topDishes = Array.from(dishStats.values())
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 6);

    const customers = Array.from(customerMap.values()).sort((a, b) =>
      b.lastOrderAt.localeCompare(a.lastOrderAt)
    );

    return {
      todaysOrders,
      dailyPaidInr,
      weeklyPaidInr,
      monthlyPaidInr,
      topDishes,
      customers,
    };
  }, [orders]);

  const q = customerSearch.trim().toLowerCase();
  const filteredCustomers = q
    ? metrics.customers.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.mobile.toLowerCase().includes(q)
      )
    : metrics.customers;

  const exportCsv = () => {
    const header = [
      "Order Ref",
      "Date",
      "Customer",
      "Mobile",
      "Fulfillment",
      "Order Status",
      "Payment Status",
      "Payment Method",
      "Total INR",
    ];
    const rows = orders.map((o) => [
      o.order_ref,
      o.created_at,
      `"${(o.customer_name || "").replace(/"/g, '""')}"`,
      o.customer_mobile,
      o.fulfillment,
      o.status,
      o.payment_status,
      o.payment_method ?? "cod",
      String(o.total_inr),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `restaurantpro-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      {/* Sales Summary */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-maroon-900">
            Sales Reports &amp; Customers
          </h2>
          <p className="text-xs text-ink-muted">
            Calculated strictly from live database orders (sales totals count
            verified paid orders only).
          </p>
        </div>
        <button
          type="button"
          onClick={exportCsv}
          className="inline-flex items-center gap-2 rounded-full border border-maroon-900/25 bg-cream-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 hover:bg-cream-200"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Export Orders CSV
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
            Today&apos;s Orders (IST)
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            {metrics.todaysOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
            Today&apos;s Paid Sales
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            {formatCurrencyINR(metrics.dailyPaidInr)}
          </p>
        </div>
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
            7-Day Paid Sales
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            {formatCurrencyINR(metrics.weeklyPaidInr)}
          </p>
        </div>
        <div className="rounded-2xl border border-gold-400/50 bg-maroon-900 p-4 text-cream-50">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-300">
            30-Day Paid Sales
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-cream-50">
            {formatCurrencyINR(metrics.monthlyPaidInr)}
          </p>
        </div>
      </div>

      {/* Best-selling dishes */}
      <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6">
        <div className="flex items-center gap-2 border-b border-cream-200 pb-3">
          <TrendingUp className="h-5 w-5 text-gold-600" aria-hidden="true" />
          <h3 className="font-serif text-2xl font-semibold text-maroon-900">
            Best-Selling Dishes
          </h3>
        </div>
        {metrics.topDishes.length === 0 ? (
          <p className="mt-4 text-xs text-ink-muted">
            No order item data recorded yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-cream-200 text-sm">
            {metrics.topDishes.map((dish) => (
              <li
                key={dish.name}
                className="flex items-center justify-between gap-4 py-2.5"
              >
                <span className="font-medium text-maroon-900">{dish.name}</span>
                <span className="text-xs text-ink-muted">
                  <strong className="text-maroon-900">{dish.quantity}</strong>{" "}
                  ordered · {formatCurrencyINR(dish.revenueInr)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Customer Directory */}
      <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6">
        <div className="flex flex-col justify-between gap-3 border-b border-cream-200 pb-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-gold-600" aria-hidden="true" />
            <h3 className="font-serif text-2xl font-semibold text-maroon-900">
              Restaurant Customers ({metrics.customers.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              placeholder="Search name or mobile..."
              className="w-full rounded-lg border border-cream-300 bg-cream-100/75 py-1.5 pl-9 pr-3 text-xs"
            />
          </div>
        </div>

        {filteredCustomers.length === 0 ? (
          <p className="mt-4 text-xs text-ink-muted">No matching customers.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-cream-200 text-[10px] uppercase tracking-[0.14em] text-ink-muted">
                  <th className="pb-2 pr-4">Customer</th>
                  <th className="pb-2 pr-4">Mobile</th>
                  <th className="pb-2 pr-4">Orders</th>
                  <th className="pb-2 pr-4">Paid Spend</th>
                  <th className="pb-2">Last Order</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {filteredCustomers.slice(0, 50).map((cust) => (
                  <tr key={`${cust.name}-${cust.mobile}`}>
                    <td className="py-2.5 pr-4 font-medium text-maroon-900">
                      {cust.name}
                    </td>
                    <td className="py-2.5 pr-4 text-ink-muted">
                      +91 {cust.mobile}
                    </td>
                    <td className="py-2.5 pr-4">{cust.orderCount}</td>
                    <td className="py-2.5 pr-4 font-semibold text-maroon-800">
                      {formatCurrencyINR(cust.paidTotalInr)}
                    </td>
                    <td className="py-2.5 text-ink-muted">
                      {new Date(cust.lastOrderAt).toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
