import type { ReactNode } from "react";
import { Info } from "lucide-react";
import type { CartTotals, FulfillmentType } from "@/types/restaurant";
import { formatCurrencyINR } from "@/lib/utils";

interface OrderSummaryCardProps {
  title?: string;
  totals: CartTotals;
  fulfillment: FulfillmentType;
  discountInr?: number;
  couponCode?: string | null;
  isLive?: boolean;
  paymentMethod?: "cod" | "razorpay";
  children?: ReactNode;
  footerAction?: ReactNode;
}

export function OrderSummaryCard({
  title = "Order Summary",
  totals,
  fulfillment,
  discountInr = 0,
  couponCode,
  isLive = false,
  paymentMethod = "cod",
  children,
  footerAction,
}: OrderSummaryCardProps) {
  const safeDiscount = Math.max(0, Math.min(discountInr, totals.subtotalInr));
  const finalTotal = Math.max(0, totals.totalInr - safeDiscount);

  return (
    <aside className="rounded-2xl border border-gold-400/40 bg-cream-50 p-6 shadow-sm sm:p-7">
      <div className="flex items-baseline justify-between border-b border-cream-200 pb-4">
        <h2 className="font-serif text-3xl font-semibold text-maroon-900">
          {title}
        </h2>
        <span className="text-xs font-semibold uppercase tracking-[0.14em] text-gold-600">
          {totals.itemCount} {totals.itemCount === 1 ? "item" : "items"}
        </span>
      </div>

      {children && (
        <div className="mt-5 border-b border-cream-200 pb-5">{children}</div>
      )}

      <dl className="mt-5 space-y-3 text-sm">
        <div className="flex items-center justify-between gap-2 text-ink-muted">
          <dt>{isLive ? "Items Subtotal" : "Items Subtotal (Demo)"}</dt>
          <dd className="font-medium text-ink">
            {formatCurrencyINR(totals.subtotalInr)}
          </dd>
        </div>

        {safeDiscount > 0 && (
          <div className="flex items-center justify-between gap-2 text-emerald-800">
            <dt>
              Coupon Discount{couponCode ? ` (${couponCode})` : ""}
            </dt>
            <dd className="font-semibold">
              -{formatCurrencyINR(safeDiscount)}
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 text-ink-muted">
          <dt>
            {fulfillment === "delivery"
              ? isLive
                ? "Delivery Charge"
                : "Delivery Charge (Sample)"
              : "Takeaway Pickup"}
          </dt>
          <dd className="font-medium text-ink">
            {totals.deliveryFeeInr > 0
              ? formatCurrencyINR(totals.deliveryFeeInr)
              : "Free"}
          </dd>
        </div>

        <div className="flex items-baseline justify-between gap-2 border-t border-gold-400/35 pt-4">
          <dt className="font-serif text-2xl font-semibold text-maroon-900">
            {isLive ? "Total Amount" : "Estimated Total"}
          </dt>
          <dd className="font-serif text-3xl font-semibold text-maroon-800">
            {formatCurrencyINR(finalTotal)}
          </dd>
        </div>
      </dl>

      <div className="mt-5 flex items-start gap-2 rounded-lg border border-cream-300 bg-cream-100 p-3 text-[11px] leading-relaxed text-ink-muted">
        <Info
          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gold-600"
          aria-hidden="true"
        />
        <p>
          {isLive
            ? paymentMethod === "razorpay"
              ? "Secured by Razorpay (UPI, Cards, Net Banking). Payment signature & amount are verified on our server."
              : "Cash on Delivery / Counter selected. Your order is saved as unpaid and settled at delivery or pickup."
            : "Sample INR prices for demonstration only. No payment is collected and orders are not transmitted to Pista House."}
        </p>
      </div>

      {footerAction && <div className="mt-6">{footerAction}</div>}
    </aside>
  );
}
