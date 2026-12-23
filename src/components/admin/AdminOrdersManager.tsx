"use client";

import { useState } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import type {
  AppRole,
  OrderRecord,
  OrderReportStats,
} from "@/types/database";
import {
  ORDER_STATUS_LABELS,
  formatPaymentMethod,
  getAllowedNextStatuses,
  type OrderStatus,
} from "@/lib/order-status";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/orders/OrderStatusBadge";
import { cn, formatCurrencyINR } from "@/lib/utils";

interface AdminOrdersManagerProps {
  restaurantId: string;
  role: AppRole;
  initialOrders: OrderRecord[];
  initialStats: OrderReportStats;
}

const FILTER_TABS: Array<{ id: "all" | OrderStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Accepted" },
  { id: "preparing", label: "Preparing" },
  { id: "ready", label: "Ready" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

type PaymentFilter = "all" | "paid" | "unpaid" | "failed";

export function AdminOrdersManager({
  restaurantId,
  role,
  initialOrders,
  initialStats,
}: AdminOrdersManagerProps) {
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);
  const [stats, setStats] = useState<OrderReportStats>(initialStats);
  const [statusFilter, setStatusFilter] = useState<"all" | OrderStatus>("all");
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>("all");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refreshOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/admin/orders?restaurantId=${encodeURIComponent(restaurantId)}`,
        { cache: "no-store" }
      );
      const data = (await response.json()) as {
        orders?: OrderRecord[];
        stats?: OrderReportStats;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Failed to load orders.");
        return;
      }
      if (data.orders) setOrders(data.orders);
      if (data.stats) setStats(data.stats);
    } catch {
      setError("Network error while refreshing orders.");
    } finally {
      setLoading(false);
    }
  };

  const handleTransition = async (orderId: string, nextStatus: OrderStatus) => {
    let statusReason: string | undefined;
    if (nextStatus === "cancelled") {
      const promptValue = window.prompt(
        "Optional cancellation reason (shown to customer):",
        ""
      );
      if (promptValue === null) return;
      statusReason = promptValue.trim() || undefined;
    }

    setUpdatingId(orderId);
    setError(null);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          status: nextStatus,
          statusReason,
        }),
      });

      const data = (await response.json()) as {
        order?: OrderRecord;
        error?: string;
      };

      if (!response.ok || !data.order) {
        setError(data.error ?? "Unable to update order status.");
        return;
      }

      await refreshOrders();
    } catch {
      setError("Network error while updating order.");
    } finally {
      setUpdatingId(null);
    }
  };

  const visibleOrders = orders.filter((order) => {
    if (statusFilter !== "all" && order.status !== statusFilter) {
      return false;
    }
    if (paymentFilter === "paid" && order.payment_status !== "paid") {
      return false;
    }
    if (
      paymentFilter === "unpaid" &&
      order.payment_status !== "unpaid" &&
      order.payment_status !== "pending"
    ) {
      return false;
    }
    if (paymentFilter === "failed" && order.payment_status !== "failed") {
      return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* KPI Statistics */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
            Total Orders
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            {stats.totalOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-300/70 bg-amber-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
            Pending
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-amber-950">
            {stats.pendingOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-300/70 bg-emerald-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-800">
            Completed
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-emerald-950">
            {stats.completedOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-rose-300/70 bg-rose-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-rose-800">
            Cancelled
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-rose-950">
            {stats.cancelledOrders}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-gold-400/50 bg-maroon-900 p-4 text-cream-50 lg:col-span-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-300">
            Collected Revenue
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-cream-50">
            {formatCurrencyINR(stats.collectedRevenueInr)}
          </p>
          <p className="mt-0.5 text-[10px] text-cream-200/75">
            Paid orders only
          </p>
        </div>
      </div>

      {/* Filter & Refresh Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {FILTER_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={cn(
                  "rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors",
                  statusFilter === tab.id
                    ? "border-maroon-900 bg-maroon-900 text-cream-50"
                    : "border-cream-300 bg-cream-50 text-maroon-900 hover:border-gold-400"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Payment:
            </span>
            {(
              [
                { id: "all", label: "All Payments" },
                { id: "paid", label: "Paid" },
                { id: "unpaid", label: "Unpaid / COD" },
                { id: "failed", label: "Failed" },
              ] as const
            ).map((pf) => (
              <button
                key={pf.id}
                type="button"
                onClick={() => setPaymentFilter(pf.id)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.1em] transition-colors",
                  paymentFilter === pf.id
                    ? "border-gold-600 bg-gold-400/25 text-maroon-900"
                    : "border-cream-300 bg-cream-50 text-ink-muted hover:border-gold-400"
                )}
              >
                {pf.label}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => void refreshOrders()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-full border border-maroon-900/25 bg-cream-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 hover:bg-cream-200 disabled:opacity-60"
        >
          <RefreshCw
            className={cn("h-3.5 w-3.5", loading && "animate-spin")}
            aria-hidden="true"
          />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-maroon-600/40 bg-maroon-100 px-4 py-3 text-sm text-maroon-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-50 px-6 py-12 text-center text-sm text-ink-muted">
          No orders found for the selected filter.
        </div>
      ) : (
        <ul className="space-y-4">
          {visibleOrders.map((order) => {
            const nextStatuses = getAllowedNextStatuses(order.status, role);
            const items = order.order_items ?? [];
            const isUpdating = updatingId === order.id;

            return (
              <li
                key={order.id}
                className="rounded-2xl border border-cream-300 bg-cream-50 p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cream-200 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-2xl font-semibold text-maroon-900">
                        {order.order_ref}
                      </span>
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.payment_status} />
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {new Date(order.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      · <span className="capitalize">{order.fulfillment}</span> ·{" "}
                      {order.customer_name} (+91 {order.customer_mobile})
                    </p>
                    {order.fulfillment === "delivery" && order.delivery_address && (
                      <p className="mt-1 text-xs text-ink-muted">
                        Address: {order.delivery_address}
                      </p>
                    )}
                    {order.instructions && (
                      <p className="mt-1 text-xs italic text-maroon-800">
                        Note: {order.instructions}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-ink-muted">
                      <span>
                        Method:{" "}
                        <strong className="text-maroon-900">
                          {formatPaymentMethod(order.payment_method)}
                        </strong>
                      </span>
                      {order.payment_transaction_id && (
                        <span className="font-mono">
                          Txn: {order.payment_transaction_id}
                        </span>
                      )}
                      {order.payment_gateway_order_id && (
                        <span className="font-mono">
                          RZP Order: {order.payment_gateway_order_id}
                        </span>
                      )}
                      {order.payment_failed_reason && (
                        <span className="text-rose-700">
                          Failure: {order.payment_failed_reason}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                      Order Total
                    </span>
                    <span className="font-serif text-2xl font-semibold text-maroon-900">
                      {formatCurrencyINR(order.total_inr)}
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  <ul className="flex flex-wrap gap-2 text-xs">
                    {items.map((item) => (
                      <li
                        key={item.id}
                        className="rounded-lg border border-cream-300 bg-cream-100 px-2.5 py-1 text-ink"
                      >
                        <span className="font-semibold">{item.quantity}&times;</span>{" "}
                        {item.item_name_snapshot}
                      </li>
                    ))}
                  </ul>

                  {nextStatuses.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {nextStatuses.map((next) => (
                        <button
                          key={next}
                          type="button"
                          disabled={isUpdating}
                          onClick={() => void handleTransition(order.id, next)}
                          className={cn(
                            "rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors disabled:opacity-50",
                            next === "cancelled"
                              ? "border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100"
                              : "bg-maroon-900 text-cream-50 hover:bg-maroon-800"
                          )}
                        >
                          {next === "confirmed"
                            ? "Accept"
                            : next === "cancelled"
                              ? "Cancel"
                              : `Mark ${ORDER_STATUS_LABELS[next]}`}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
