"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  LogIn,
  ShoppingBag,
  ShieldAlert,
  Tag,
  Wallet,
  X,
} from "lucide-react";
import type {
  CheckoutFieldErrors,
  CheckoutFormValues,
  DemoOrderReceipt,
} from "@/types/restaurant";
import { validateCheckoutInput } from "@/lib/cart";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { startRazorpayPaymentFlow } from "@/lib/razorpay-client";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { useCart } from "./CartProvider";
import { FulfillmentSelector } from "./FulfillmentSelector";
import { OrderSummaryCard } from "./OrderSummaryCard";

const EMPTY_FORM: CheckoutFormValues = {
  customerName: "",
  mobileNumber: "",
  deliveryAddress: "",
  instructions: "",
};

function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function CheckoutView({
  razorpayEnabled = false,
}: {
  razorpayEnabled?: boolean;
}) {
  const router = useRouter();
  const {
    lines,
    items,
    fulfillment,
    isHydrated,
    deliveryEnabled,
    takeawayEnabled,
    configuredDeliveryFeeInr,
    isSupabaseLive,
    itemCount,
    subtotalInr,
    deliveryFeeInr,
    totalInr,
    setFulfillment,
    clearCart,
  } = useCart();

  const [values, setValues] = useState<CheckoutFormValues>(EMPTY_FORM);
  const [errors, setErrors] = useState<CheckoutFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<DemoOrderReceipt | null>(null);

  const [authChecked, setAuthChecked] = useState(!isSupabaseLive);
  const [isSignedIn, setIsSignedIn] = useState(false);

  const [paymentMethod, setPaymentMethod] = useState<"cod" | "razorpay">(
    razorpayEnabled ? "razorpay" : "cod"
  );
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [couponInput, setCouponInput] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    title: string;
    discountInr: number;
  } | null>(null);

  const cartSignature = useMemo(
    () =>
      JSON.stringify({
        fulfillment,
        lines: lines.map((l) => `${l.itemId}:${l.quantity}`),
      }),
    [lines, fulfillment]
  );
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() =>
    generateIdempotencyKey()
  );

  useEffect(() => {
    setIdempotencyKey(generateIdempotencyKey());
  }, [cartSignature]);

  useEffect(() => {
    if (!isSupabaseLive) {
      setAuthChecked(true);
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setAuthChecked(true);
      return;
    }

    let cancelled = false;

    async function loadUserAndProfile() {
      try {
        const {
          data: { user },
        } = await supabase!.auth.getUser();
        if (cancelled) return;

        if (!user) {
          setIsSignedIn(false);
          setAuthChecked(true);
          return;
        }

        setIsSignedIn(true);
        const { data: profile } = await supabase!
          .from("profiles")
          .select("full_name, phone, default_address")
          .eq("id", user.id)
          .maybeSingle();

        if (cancelled) return;
        if (profile) {
          setValues((prev) => ({
            ...prev,
            customerName:
              prev.customerName || (profile.full_name as string | null) || "",
            mobileNumber:
              prev.mobileNumber || (profile.phone as string | null) || "",
            deliveryAddress:
              prev.deliveryAddress ||
              (profile.default_address as string | null) ||
              "",
          }));
        }
      } catch {
        // Ignore non-fatal prefill errors
      } finally {
        if (!cancelled) {
          setAuthChecked(true);
        }
      }
    }

    loadUserAndProfile();
    return () => {
      cancelled = true;
    };
  }, [isSupabaseLive]);

  const handleApplyCoupon = async () => {
    const trimmed = couponInput.trim().toUpperCase();
    if (!trimmed) {
      setCouponError("Enter a coupon code.");
      return;
    }
    setCouponError(null);
    setCouponLoading(true);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: trimmed, subtotalInr }),
      });
      const data = (await response.json()) as {
        valid?: boolean;
        code?: string;
        title?: string;
        discountInr?: number;
        message?: string;
        error?: string;
      };
      if (!response.ok || !data.valid) {
        setCouponError(
          data.message ?? data.error ?? "Coupon could not be applied."
        );
        return;
      }
      setAppliedCoupon({
        code: data.code ?? trimmed,
        title: data.title ?? trimmed,
        discountInr: data.discountInr ?? 0,
      });
      setCouponInput(data.code ?? trimmed);
    } catch {
      setCouponError("Unable to validate coupon right now.");
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponError(null);
    setCouponInput("");
  };

  const updateField = (field: keyof CheckoutFormValues, value: string) => {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (serverError) {
      setServerError(null);
    }
  };

  const handleFulfillmentChange = (next: "delivery" | "takeaway") => {
    setFulfillment(next);
    if (next === "takeaway" && errors.deliveryAddress) {
      setErrors((prev) => {
        const copy = { ...prev };
        delete copy.deliveryAddress;
        return copy;
      });
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setServerError(null);

    const clientCheck = validateCheckoutInput(values, fulfillment);
    if (!clientCheck.valid) {
      setErrors(clientCheck.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      if (isSupabaseLive) {
        let orderId = pendingOrderId;

        if (!orderId) {
          const response = await fetch("/api/orders", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              items: lines,
              fulfillment,
              customer: values,
              couponCode: appliedCoupon?.code,
              idempotencyKey,
            }),
          });

          const data = (await response.json()) as {
            orderId?: string;
            orderRef?: string;
            order?: { id: string; orderNumber: string };
            error?: string;
            fieldErrors?: CheckoutFieldErrors;
          };

          const createdOrderId = data.orderId ?? data.order?.id;

          if (!response.ok || !createdOrderId) {
            if (data.fieldErrors) {
              setErrors(data.fieldErrors);
            }
            setServerError(
              data.error ?? "Unable to place order. Please review your details."
            );
            return;
          }

          orderId = createdOrderId;
          setPendingOrderId(createdOrderId);
        }

        if (paymentMethod === "cod") {
          clearCart();
          setValues(EMPTY_FORM);
          router.push(`/orders/${orderId}`);
          return;
        }

        setIsProcessingPayment(true);
        const rzpResult = await startRazorpayPaymentFlow({ orderId });
        setIsProcessingPayment(false);

        if (rzpResult.status === "paid") {
          clearCart();
          setValues(EMPTY_FORM);
          router.push(`/orders/${orderId}?payment=success`);
          return;
        }

        setServerError(rzpResult.message);
        return;
      }

      const response = await fetch("/api/orders/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: lines,
          fulfillment,
          customer: values,
        }),
      });

      const data = (await response.json()) as DemoOrderReceipt & {
        error?: string;
        fieldErrors?: CheckoutFieldErrors;
      };

      if (!response.ok) {
        if (data.fieldErrors) {
          setErrors(data.fieldErrors);
        }
        setServerError(
          data.error ?? "Unable to validate demo order. Please check your details."
        );
        return;
      }

      setReceipt(data);
      clearCart();
      setValues(EMPTY_FORM);
    } catch {
      setServerError(
        isSupabaseLive
          ? "Network error while placing your order. Please try again."
          : "Network error while validating demo order. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isHydrated) {
    return (
      <div
        role="status"
        aria-label="Loading demo checkout"
        className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="h-[460px] animate-pulse rounded-2xl border border-cream-300 bg-cream-50 lg:col-span-7" />
        <div className="h-80 animate-pulse rounded-2xl border border-cream-300 bg-cream-50 lg:col-span-5" />
      </div>
    );
  }

  // Demo receipt after server validation
  if (receipt) {
    return (
      <div className="mx-auto mt-10 max-w-3xl rounded-2xl border border-gold-400/50 bg-cream-50 p-6 shadow-md sm:p-10">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>
          <span className="mt-4 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-amber-900">
            Demo Preview · Not Transmitted
          </span>
          <h2 className="mt-3 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
            Demo Order Validated
          </h2>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
            {receipt.message}
          </p>
        </div>

        <div className="mt-6 flex items-start gap-3 rounded-xl border border-gold-400/45 bg-maroon-900 px-4 py-3.5 text-xs leading-relaxed text-cream-100">
          <ShieldAlert
            className="mt-0.5 h-4 w-4 shrink-0 text-gold-300"
            aria-hidden="true"
          />
          <p>
            <strong className="font-semibold text-gold-200">
              Important Notice:
            </strong>{" "}
            Reference <code className="font-mono text-gold-300">{receipt.demoReference}</code>{" "}
            is a local demo preview only. Your order was{" "}
            <strong className="font-semibold text-cream-50">NOT</strong> placed
            with Pista House, Kurnool, and no payment was charged.
          </p>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-y border-cream-200 py-5 text-sm sm:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
              Customer (Demo)
            </p>
            <p className="mt-1 font-semibold text-maroon-900">
              {receipt.customer.customerName}
            </p>
            <p className="text-ink-muted">+91 {receipt.customer.mobileNumber}</p>
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
              Fulfillment
            </p>
            <p className="mt-1 font-semibold capitalize text-maroon-900">
              {receipt.fulfillment}
            </p>
            {receipt.fulfillment === "delivery" && (
              <p className="text-ink-muted">{receipt.customer.deliveryAddress}</p>
            )}
          </div>
          {receipt.customer.instructions && (
            <div className="sm:col-span-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
                Order Instructions
              </p>
              <p className="mt-1 text-ink-muted">
                {receipt.customer.instructions}
              </p>
            </div>
          )}
        </div>

        <ul className="mt-5 space-y-2.5 text-sm">
          {receipt.items.map((line) => (
            <li
              key={line.itemId}
              className="flex items-baseline justify-between gap-3"
            >
              <span className="text-ink">
                <strong className="font-semibold text-maroon-900">
                  {line.quantity}&times;
                </strong>{" "}
                {line.name}
              </span>
              <span className="shrink-0 font-medium text-maroon-800">
                {formatCurrencyINR(line.lineTotalInr)}
              </span>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-2 border-t border-cream-200 pt-4 text-sm">
          <div className="flex justify-between text-ink-muted">
            <dt>Subtotal (Server Verified Demo)</dt>
            <dd>{formatCurrencyINR(receipt.totals.subtotalInr)}</dd>
          </div>
          <div className="flex justify-between text-ink-muted">
            <dt>
              {receipt.fulfillment === "delivery"
                ? "Delivery Charge (Sample)"
                : "Takeaway Pickup"}
            </dt>
            <dd>
              {receipt.totals.deliveryFeeInr > 0
                ? formatCurrencyINR(receipt.totals.deliveryFeeInr)
                : "Free"}
            </dd>
          </div>
          <div className="flex items-baseline justify-between border-t border-gold-400/35 pt-3">
            <dt className="font-serif text-2xl font-semibold text-maroon-900">
              Demo Total
            </dt>
            <dd className="font-serif text-3xl font-semibold text-maroon-800">
              {formatCurrencyINR(receipt.totals.totalInr)}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/menu"
            className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 transition-colors hover:bg-maroon-800"
          >
            Back to Menu
          </Link>
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-full border border-maroon-800/35 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-maroon-900 transition-colors hover:bg-cream-200"
          >
            Return Home
          </Link>
        </div>
      </div>
    );
  }

  // Empty cart guard
  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-gold-500/60 bg-cream-50 px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
          <ShoppingBag className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 className="mt-5 font-serif text-3xl font-semibold text-maroon-900">
          Add Items Before Checking Out
        </h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
          Your shopping cart is currently empty. Add at least one item from our
          demonstration menu to preview demo checkout.
        </p>
        <Link
          href="/menu"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 transition-colors hover:bg-maroon-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12"
    >
      {/* Left: Customer details & fulfillment */}
      <div className="space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-8 lg:col-span-7">
        <div className="border-b border-cream-200 pb-4">
          <h2 className="font-serif text-3xl font-semibold text-maroon-900">
            Customer &amp; Fulfillment Details
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {isSupabaseLive
              ? "Prices and availability are verified on the server before saving your order."
              : "Demo validation only — details are not stored or sent to Pista House."}
          </p>
        </div>

        {isSupabaseLive && authChecked && !isSignedIn && (
          <div className="flex flex-col gap-3 rounded-xl border border-gold-400/60 bg-maroon-900 px-5 py-4 text-cream-100 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <LogIn
                className="mt-0.5 h-5 w-5 shrink-0 text-gold-300"
                aria-hidden="true"
              />
              <div>
                <p className="text-sm font-semibold text-cream-50">
                  Sign in required to place an order
                </p>
                <p className="mt-0.5 text-xs text-cream-200/85">
                  Your cart is saved locally. Sign in or create a customer
                  account to submit and track your order.
                </p>
              </div>
            </div>
            <Link
              href="/login?next=/checkout"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-gold-400 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-950 transition-colors hover:bg-gold-300"
            >
              Sign In
            </Link>
          </div>
        )}

        <FulfillmentSelector
          value={fulfillment}
          onChange={handleFulfillmentChange}
          deliveryEnabled={deliveryEnabled}
          takeawayEnabled={takeawayEnabled}
          deliveryFeeInr={configuredDeliveryFeeInr}
          isLive={isSupabaseLive}
        />

        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-maroon-600/40 bg-maroon-100 px-4 py-3 text-sm text-maroon-900"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700"
              aria-hidden="true"
            />
            <p>{serverError}</p>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="customer-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Full Name <span className="text-maroon-600">*</span>
            </label>
            <input
              id="customer-name"
              name="customerName"
              type="text"
              autoComplete="name"
              value={values.customerName}
              onChange={(e) => updateField("customerName", e.target.value)}
              placeholder="e.g. Ananya Reddy"
              aria-invalid={Boolean(errors.customerName)}
              aria-describedby={
                errors.customerName ? "customer-name-error" : undefined
              }
              className={cn(
                "w-full rounded-lg border bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:bg-cream-50 focus:outline-none focus:ring-2",
                errors.customerName
                  ? "border-maroon-600 focus:border-maroon-700 focus:ring-maroon-600/25"
                  : "border-cream-300 focus:border-gold-500 focus:ring-gold-400/35"
              )}
            />
            {errors.customerName && (
              <p
                id="customer-name-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-maroon-700"
              >
                {errors.customerName}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="mobile-number"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Mobile Number <span className="text-maroon-600">*</span>
            </label>
            <input
              id="mobile-number"
              name="mobileNumber"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={values.mobileNumber}
              onChange={(e) => updateField("mobileNumber", e.target.value)}
              placeholder="10-digit Indian mobile"
              aria-invalid={Boolean(errors.mobileNumber)}
              aria-describedby={
                errors.mobileNumber ? "mobile-number-error" : undefined
              }
              className={cn(
                "w-full rounded-lg border bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:bg-cream-50 focus:outline-none focus:ring-2",
                errors.mobileNumber
                  ? "border-maroon-600 focus:border-maroon-700 focus:ring-maroon-600/25"
                  : "border-cream-300 focus:border-gold-500 focus:ring-gold-400/35"
              )}
            />
            {errors.mobileNumber && (
              <p
                id="mobile-number-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-maroon-700"
              >
                {errors.mobileNumber}
              </p>
            )}
          </div>
        </div>

        {fulfillment === "delivery" && (
          <div>
            <label
              htmlFor="delivery-address"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Delivery Address <span className="text-maroon-600">*</span>
            </label>
            <textarea
              id="delivery-address"
              name="deliveryAddress"
              rows={3}
              autoComplete="street-address"
              value={values.deliveryAddress}
              onChange={(e) => updateField("deliveryAddress", e.target.value)}
              placeholder="House/Flat no., street, landmark, Kurnool area & PIN code"
              aria-invalid={Boolean(errors.deliveryAddress)}
              aria-describedby={
                errors.deliveryAddress ? "delivery-address-error" : undefined
              }
              className={cn(
                "w-full rounded-lg border bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:bg-cream-50 focus:outline-none focus:ring-2",
                errors.deliveryAddress
                  ? "border-maroon-600 focus:border-maroon-700 focus:ring-maroon-600/25"
                  : "border-cream-300 focus:border-gold-500 focus:ring-gold-400/35"
              )}
            />
            {errors.deliveryAddress && (
              <p
                id="delivery-address-error"
                role="alert"
                className="mt-1.5 text-xs font-medium text-maroon-700"
              >
                {errors.deliveryAddress}
              </p>
            )}
          </div>
        )}

        <div>
          <label
            htmlFor="order-instructions"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
          >
            Order Instructions{" "}
            <span className="font-normal normal-case tracking-normal text-ink-muted">
              (Optional)
            </span>
          </label>
          <textarea
            id="order-instructions"
            name="instructions"
            rows={2}
            value={values.instructions}
            onChange={(e) => updateField("instructions", e.target.value)}
            placeholder="Spice preference, cutlery note, or gate directions"
            aria-invalid={Boolean(errors.instructions)}
            aria-describedby={
              errors.instructions ? "instructions-error" : undefined
            }
            className={cn(
              "w-full rounded-lg border bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted/60 transition-colors focus:bg-cream-50 focus:outline-none focus:ring-2",
              errors.instructions
                ? "border-maroon-600 focus:border-maroon-700 focus:ring-maroon-600/25"
                : "border-cream-300 focus:border-gold-500 focus:ring-gold-400/35"
            )}
          />
          {errors.instructions && (
            <p
              id="instructions-error"
              role="alert"
              className="mt-1.5 text-xs font-medium text-maroon-700"
            >
              {errors.instructions}
            </p>
          )}
        </div>

        {isSupabaseLive && (
          <div className="border-t border-cream-200 pt-5">
            <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900">
              Payment Method
            </h3>
            <div
              role="radiogroup"
              aria-label="Payment method"
              className="grid grid-cols-1 gap-3 sm:grid-cols-2"
            >
              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === "razorpay"}
                disabled={!razorpayEnabled}
                onClick={() => {
                  setPaymentMethod("razorpay");
                  if (serverError) setServerError(null);
                }}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-all disabled:cursor-not-allowed disabled:opacity-55",
                  paymentMethod === "razorpay"
                    ? "border-maroon-900 bg-maroon-900 text-cream-50 shadow-sm"
                    : "border-cream-300 bg-cream-100/60 text-ink hover:border-gold-400"
                )}
              >
                <CreditCard
                  className={cn(
                    "mt-0.5 h-5 w-5 shrink-0",
                    paymentMethod === "razorpay"
                      ? "text-gold-300"
                      : "text-maroon-800"
                  )}
                  aria-hidden="true"
                />
                <div>
                  <span className="block font-semibold text-sm">
                    Pay Online (Razorpay)
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-xs",
                      paymentMethod === "razorpay"
                        ? "text-cream-200/85"
                        : "text-ink-muted"
                    )}
                  >
                    {razorpayEnabled
                      ? "UPI, Debit/Credit Cards, Net Banking & Wallets"
                      : "Configure RAZORPAY_KEY_ID & SECRET in .env.local"}
                  </span>
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={paymentMethod === "cod"}
                onClick={() => {
                  setPaymentMethod("cod");
                  if (serverError) setServerError(null);
                }}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-left transition-all",
                  paymentMethod === "cod"
                    ? "border-maroon-900 bg-maroon-900 text-cream-50 shadow-sm"
                    : "border-cream-300 bg-cream-100/60 text-ink hover:border-gold-400"
                )}
              >
                <Wallet
                  className={cn(
                    "mt-0.5 h-5 w-5 shrink-0",
                    paymentMethod === "cod"
                      ? "text-gold-300"
                      : "text-maroon-800"
                  )}
                  aria-hidden="true"
                />
                <div>
                  <span className="block font-semibold text-sm">
                    Cash on Delivery / Counter
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-xs",
                      paymentMethod === "cod"
                        ? "text-cream-200/85"
                        : "text-ink-muted"
                    )}
                  >
                    Pay in cash or UPI at delivery or pickup
                  </span>
                </div>
              </button>
            </div>

            {pendingOrderId && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
                <span>
                  Your order is saved and awaiting payment. Retrying will{" "}
                  <strong>not</strong> create a duplicate order.
                </span>
                <Link
                  href={`/orders/${pendingOrderId}`}
                  className="font-semibold underline hover:text-maroon-900"
                >
                  View Order Status
                </Link>
              </div>
            )}
          </div>
        )}

        <div className="pt-2">
          <Link
            href="/cart"
            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 transition-colors hover:text-gold-600"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Edit Cart Items
          </Link>
        </div>
      </div>

      {/* Right: Pre-submission Order Summary + Submit */}
      <div className="lg:sticky lg:top-28 lg:col-span-5">
        <OrderSummaryCard
          title="Review Order"
          totals={{ itemCount, subtotalInr, deliveryFeeInr, totalInr }}
          fulfillment={fulfillment}
          discountInr={appliedCoupon?.discountInr ?? 0}
          couponCode={appliedCoupon?.code}
          isLive={isSupabaseLive}
          paymentMethod={paymentMethod}
          footerAction={
            <button
              type="submit"
              disabled={
                isSubmitting ||
                isProcessingPayment ||
                (isSupabaseLive && authChecked && !isSignedIn)
              }
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-gold-400 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-maroon-950 shadow-sm transition-colors hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-maroon-900 disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSubmitting || isProcessingPayment ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  {isProcessingPayment
                    ? "Opening Razorpay..."
                    : isSupabaseLive
                      ? "Placing Order..."
                      : "Validating Demo Order..."}
                </>
              ) : isSupabaseLive ? (
                paymentMethod === "razorpay" ? (
                  pendingOrderId ? (
                    "Retry Online Payment"
                  ) : (
                    "Proceed to Pay Online"
                  )
                ) : (
                  "Place Order (Cash on Delivery)"
                )
              ) : (
                "Submit Demo Order Preview"
              )}
            </button>
          }
        >
          <ul className="space-y-3 text-sm">
            {items.map(({ item, quantity, lineTotalInr }) => (
              <li
                key={item.id}
                className="flex items-start justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-medium text-maroon-900">
                    <span className="font-semibold">{quantity}&times;</span>{" "}
                    {item.name}
                  </p>
                  <p className="text-xs text-ink-muted">
                    {formatCurrencyINR(item.priceInr)} each
                  </p>
                </div>
                <span className="shrink-0 font-semibold text-maroon-800">
                  {formatCurrencyINR(lineTotalInr)}
                </span>
              </li>
            ))}
          </ul>

          {isSupabaseLive && (
            <div className="mt-5 border-t border-cream-200 pt-4">
              <label
                htmlFor="coupon-code"
                className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-maroon-900"
              >
                <Tag className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                Promo / Coupon Code
              </label>
              {appliedCoupon ? (
                <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                  <div>
                    <span className="font-mono font-semibold">{appliedCoupon.code}</span>{" "}
                    applied (-{formatCurrencyINR(appliedCoupon.discountInr)})
                  </div>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    aria-label="Remove coupon"
                    className="rounded p-1 text-emerald-800 hover:bg-emerald-100"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    id="coupon-code"
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError(null);
                    }}
                    placeholder="Enter code (e.g. ROYAL10)"
                    className="min-w-0 flex-1 rounded-lg border border-cream-300 bg-cream-100/70 px-3 py-2 text-xs uppercase text-ink placeholder:normal-case placeholder:text-ink-muted/60 focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    disabled={couponLoading || !isSignedIn}
                    className="shrink-0 rounded-lg border border-maroon-900 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 transition-colors hover:bg-maroon-900 hover:text-cream-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {couponLoading ? "..." : "Apply"}
                  </button>
                </div>
              )}
              {couponError && (
                <p className="mt-1.5 text-xs font-medium text-maroon-700">
                  {couponError}
                </p>
              )}
            </div>
          )}
        </OrderSummaryCard>
      </div>
    </form>
  );
}
