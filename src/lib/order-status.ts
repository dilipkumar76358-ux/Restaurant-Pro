import type { AppRole } from "@/types/database";

export type OrderStatus =
  | "pending"
  | "confirmed"
  | "preparing"
  | "ready"
  | "completed"
  | "cancelled";

export type PaymentStatus =
  | "unpaid"
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Accepted",
  preparing: "Preparing",
  ready: "Ready",
  completed: "Completed",
  cancelled: "Cancelled",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  unpaid: "Unpaid (Pay at Delivery / Counter)",
  pending: "Payment Pending",
  paid: "Paid",
  failed: "Payment Failed",
  refunded: "Refunded",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cod: "Cash on Delivery / Counter",
  razorpay: "Razorpay Online",
  upi: "UPI",
  card: "Debit / Credit Card",
  netbanking: "Net Banking",
  wallet: "Wallet",
  emi: "EMI",
};

export function formatPaymentMethod(method?: string | null): string {
  if (!method) return "Cash on Delivery / Counter";
  const key = method.trim().toLowerCase();
  return PAYMENT_METHOD_LABELS[key] ?? method.toUpperCase();
}

/**
 * Valid order lifecycle transitions.
 */
const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["completed"],
  completed: [],
  cancelled: [],
};

const KITCHEN_ALLOWED_TARGETS = new Set<OrderStatus>(["preparing", "ready"]);

export function getAllowedNextStatuses(
  current: OrderStatus,
  role: AppRole
): OrderStatus[] {
  const nextOptions = ALLOWED_TRANSITIONS[current] ?? [];
  if (role === "kitchen_staff") {
    return nextOptions.filter((target) => KITCHEN_ALLOWED_TARGETS.has(target));
  }
  if (
    role === "platform_super_admin" ||
    role === "restaurant_admin" ||
    role === "restaurant_manager"
  ) {
    return nextOptions;
  }
  return [];
}

export function isValidOrderStatusTransition(
  current: OrderStatus,
  next: OrderStatus,
  role: AppRole
): boolean {
  return getAllowedNextStatuses(current, role).includes(next);
}
