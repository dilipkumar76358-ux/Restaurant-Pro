"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  RefreshCw,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import type { OrderRecord } from "@/types/database";
import {
  ORDER_STATUS_LABELS,
  formatPaymentMethod,
  type OrderStatus,
} from "@/lib/order-status";
import { startRazorpayPaymentFlow } from "@/lib/razorpay-client";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { OrderStatusBadge, PaymentStatusBadge } from "./OrderStatusBadge";

const ACTIVE_STATUSES = new Set<OrderStatus>([
  "pending",
  "confirmed",
  "preparing",
  "ready",
]);

const TRACKING_STEPS: OrderStatus[] = [
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
];

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function OrderTrackerView({
  initialOrder,
  showPaymentSuccess = false,
}: {
  initialOrder: OrderRecord;
  showPaymentSuccess?: boolean;
}) {
  const [order, setOrder] = useState<OrderRecord>(initialOrder);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRetryingPayment, setIsRetryingPayment] = useState(false);
  const [paymentMessage, setPaymentMessage] = useState<string | null>(
    showPaymentSuccess
      ? "Payment verified! Your order is confirmed and sent to the kitchen."
      : null
  );
  const [lastUpdated, setLastUpdated] = useState<Date>(() => new Date());

  const refreshOrder = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const response = await fetch(`/api/orders/${order.id}`, {
        cache: "no-store",
      });
      if (!response.ok) return;
      const data = (await response.json()) as { order?: OrderRecord };
      if (data.order) {
        setOrder(data.order);
        setLastUpdated(new Date());
      }
    } catch {
      // Ignore transient polling failures
    } finally {
      setIsRefreshing(false);
    }
  }, [order.id]);

  const isActive = ACTIVE_STATUSES.has(order.status);
  const canRetryPayment =
    order.status !== "cancelled" &&
    (order.payment_status === "failed" ||
      (order.payment_status === "pending" &&
        order.payment_method === "razorpay"));

  const handleRetryPayment = async () => {
    setIsRetryingPayment(true);
    setPaymentMessage(null);
    const result = await startRazorpayPaymentFlow({ orderId: order.id });
    setPaymentMessage(result.message);
    setIsRetryingPayment(false);
    await refreshOrder();
  };

  useEffect(() => {
    if (!isActive) return;
    const timer = setInterval(() => {
      void refreshOrder();
    }, 15000);
    return () => clearInterval(timer);
  }, [isActive, refreshOrder]);

  const currentStepIndex = TRACKING_STEPS.indexOf(order.status);
  const items = order.order_items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/orders"
          className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:text-gold-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to My Orders
        </Link>

        <div className="flex items-center gap-3">
          <span className="text-[11px] text-ink-muted">
            Updated {lastUpdated.toLocaleTimeString("en-IN", { timeStyle: "short" })}
            {isActive ? " · Auto-refreshing" : ""}
          </span>
          <button
            type="button"
            onClick={() => void refreshOrder()}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-maroon-900/25 bg-cream-50 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 transition-colors hover:bg-cream-200 disabled:opacity-60"
          >
            <RefreshCw
              className={cn("h-3.5 w-3.5", isRefreshing && "animate-spin")}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>
      </div>

      {/* Header & Status Progress */}
      <div className="rounded-2xl border border-gold-400/45 bg-cream-50 p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cream-200 pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">
              Order Number
            </p>
            <h2 className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
              {order.order_ref}
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              Placed on {formatDateTime(order.created_at)} ·{" "}
              <span className="capitalize">{order.fulfillment}</span>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <PaymentStatusBadge status={order.payment_status} />
          </div>
        </div>

        {order.status === "cancelled" ? (
          <div className="mt-5 flex items-start gap-3 rounded-xl border border-rose-300 bg-rose-50 px-4 py-3.5 text-sm text-rose-900">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">This order was cancelled.</p>
              {order.status_reason && (
                <p className="mt-0.5 text-xs text-rose-800">{order.status_reason}</p>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-6">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {TRACKING_STEPS.map((step, index) => {
                const reached = currentStepIndex >= index;
                const isCurrent = order.status === step;
                return (
                  <div
                    key={step}
                    className={cn(
                      "rounded-xl border px-3 py-3 transition-colors",
                      isCurrent
                        ? "border-maroon-900 bg-maroon-900 text-cream-50"
                        : reached
                          ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                          : "border-cream-300 bg-cream-100/70 text-ink-muted"
                    )}
                  >
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em]">
                      {reached ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{ORDER_STATUS_LABELS[step]}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {paymentMessage && (
          <div
            role="status"
            className={cn(
              "mt-5 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm",
              order.payment_status === "paid"
                ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                : "border-amber-300 bg-amber-50 text-amber-950"
            )}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{paymentMessage}</p>
          </div>
        )}

        {order.payment_status === "paid" ? (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3.5 text-xs text-emerald-950">
            <div className="flex items-start gap-2.5">
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Paid via {formatPaymentMethod(order.payment_method)}
                </p>
                {order.payment_transaction_id && (
                  <p className="mt-0.5 font-mono text-[11px] text-emerald-800">
                    Transaction ID: {order.payment_transaction_id}
                  </p>
                )}
              </div>
            </div>
            {order.payment_verified_at && (
              <span className="text-[11px] text-emerald-800">
                Verified {formatDateTime(order.payment_verified_at)}
              </span>
            )}
          </div>
        ) : (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gold-400/40 bg-maroon-900 px-4 py-3.5 text-xs text-cream-100">
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-gold-300" aria-hidden="true" />
              <div>
                <p>
                  Payment method:{" "}
                  <strong className="text-gold-200">
                    {formatPaymentMethod(order.payment_method)}
                  </strong>{" "}
                  · Status:{" "}
                  <strong className="text-gold-200">{order.payment_status}</strong>
                </p>
                {order.payment_failed_reason && (
                  <p className="mt-0.5 text-rose-200">
                    {order.payment_failed_reason}
                  </p>
                )}
              </div>
            </div>
            {canRetryPayment && (
              <button
                type="button"
                onClick={() => void handleRetryPayment()}
                disabled={isRetryingPayment}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gold-400 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-maroon-950 hover:bg-gold-300 disabled:opacity-60"
              >
                {isRetryingPayment && (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                )}
                Retry Online Payment
              </button>
            )}
          </div>
        )}
      </div>

      {/* Items + Customer Info */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm lg:col-span-7">
          <h3 className="font-serif text-2xl font-semibold text-maroon-900">
            Ordered Items
          </h3>
          <ul className="mt-4 divide-y divide-cream-200">
            {items.map((item) => (
              <li
                key={item.id}
                className="flex items-center justify-between gap-4 py-3 text-sm"
              >
                <div>
                  <p className="font-medium text-maroon-900">
                    <span className="font-semibold">{item.quantity}&times;</span>{" "}
                    {item.item_name_snapshot}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {formatCurrencyINR(item.unit_price_inr_snapshot)} each
                  </p>
                </div>
                <span className="font-semibold text-maroon-800">
                  {formatCurrencyINR(item.line_total_inr)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-cream-200 pt-4 text-sm">
            <div className="flex justify-between text-ink-muted">
              <dt>Subtotal</dt>
              <dd>{formatCurrencyINR(order.subtotal_inr)}</dd>
            </div>
            {order.discount_inr > 0 && (
              <div className="flex justify-between text-emerald-800">
                <dt>
                  Discount{order.coupon_code ? ` (${order.coupon_code})` : ""}
                </dt>
                <dd>-{formatCurrencyINR(order.discount_inr)}</dd>
              </div>
            )}
            <div className="flex justify-between text-ink-muted">
              <dt>Delivery Fee</dt>
              <dd>
                {order.delivery_fee_inr > 0
                  ? formatCurrencyINR(order.delivery_fee_inr)
                  : "Free"}
              </dd>
            </div>
            <div className="flex justify-between border-t border-gold-400/35 pt-3 font-serif text-2xl font-semibold text-maroon-900">
              <dt>Total</dt>
              <dd>{formatCurrencyINR(order.total_inr)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm lg:col-span-5">
          <h3 className="font-serif text-2xl font-semibold text-maroon-900">
            Fulfillment Details
          </h3>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-600">
                Customer Name
              </dt>
              <dd className="mt-0.5 font-medium text-maroon-900">
                {order.customer_name}
              </dd>
            </div>
            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-600">
                Mobile
              </dt>
              <dd className="mt-0.5 text-ink-muted">+91 {order.customer_mobile}</dd>
            </div>
            {order.fulfillment === "delivery" && order.delivery_address && (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-600">
                  Delivery Address
                </dt>
                <dd className="mt-0.5 text-ink-muted">{order.delivery_address}</dd>
              </div>
            )}
            {order.instructions && (
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gold-600">
                  Order Instructions
                </dt>
                <dd className="mt-0.5 text-ink-muted">{order.instructions}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
    </div>
  );
}
