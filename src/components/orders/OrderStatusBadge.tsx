import {
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  type OrderStatus,
  type PaymentStatus,
} from "@/lib/order-status";
import { cn } from "@/lib/utils";

const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  pending: "border-amber-300 bg-amber-50 text-amber-900",
  confirmed: "border-sky-300 bg-sky-50 text-sky-900",
  preparing: "border-orange-300 bg-orange-50 text-orange-900",
  ready: "border-emerald-300 bg-emerald-50 text-emerald-900",
  completed: "border-emerald-400 bg-emerald-100 text-emerald-950",
  cancelled: "border-rose-300 bg-rose-50 text-rose-900",
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  unpaid: "border-cream-300 bg-cream-100 text-ink-muted",
  pending: "border-amber-300 bg-amber-50 text-amber-900",
  paid: "border-emerald-300 bg-emerald-50 text-emerald-900",
  failed: "border-rose-300 bg-rose-50 text-rose-900",
  refunded: "border-slate-300 bg-slate-100 text-slate-800",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em]",
        ORDER_STATUS_STYLES[status]
      )}
    >
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em]",
        PAYMENT_STATUS_STYLES[status]
      )}
    >
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}
