"use client";

export interface RazorpaySuccessResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface RazorpayFailureResponse {
  error?: {
    code?: string;
    description?: string;
    reason?: string;
  };
}

interface RazorpayOptions {
  key: string;
  amount: number;
  currency: string;
  name: string;
  description: string;
  order_id: string;
  prefill?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  theme?: {
    color?: string;
  };
  handler: (response: RazorpaySuccessResponse) => void;
  modal?: {
    ondismiss?: () => void;
  };
}

interface RazorpayInstance {
  open: () => void;
  on: (event: string, cb: (res: RazorpayFailureResponse) => void) => void;
}

declare global {
  interface Window {
    Razorpay?: new (options: RazorpayOptions) => RazorpayInstance;
  }
}

let scriptLoadPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      scriptLoadPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return scriptLoadPromise;
}

export interface StartRazorpayPaymentResult {
  status: "paid" | "failed" | "cancelled" | "error";
  message: string;
  method?: string;
}

/**
 * Initializes a server-side Razorpay order, opens Razorpay Checkout,
 * and verifies the signature & amount on the server before returning success.
 */
export async function startRazorpayPaymentFlow(params: {
  orderId: string;
  restaurantName?: string;
}): Promise<StartRazorpayPaymentResult> {
  const loaded = await loadRazorpayCheckoutScript();
  if (!loaded || !window.Razorpay) {
    return {
      status: "error",
      message:
        "Unable to load Razorpay Checkout. Please check your internet connection and retry.",
    };
  }

  const createRes = await fetch("/api/payments/razorpay/create-order", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ orderId: params.orderId }),
  });

  const createData = (await createRes.json()) as {
    keyId?: string;
    razorpayOrderId?: string;
    amountPaise?: number;
    currency?: string;
    orderRef?: string;
    prefill?: { name?: string; contact?: string; email?: string };
    error?: string;
  };

  if (
    !createRes.ok ||
    !createData.keyId ||
    !createData.razorpayOrderId ||
    !createData.amountPaise
  ) {
    return {
      status: "error",
      message: createData.error ?? "Unable to start Razorpay payment.",
    };
  }

  const razorpayOrderId = createData.razorpayOrderId;

  return new Promise<StartRazorpayPaymentResult>((resolve) => {
    let settled = false;
    const RazorpayCtor = window.Razorpay!;

    const rzp = new RazorpayCtor({
      key: createData.keyId!,
      amount: createData.amountPaise!,
      currency: createData.currency ?? "INR",
      name: params.restaurantName ?? "Pista House Kurnool",
      description: `Order ${createData.orderRef ?? ""}`.trim(),
      order_id: razorpayOrderId,
      prefill: createData.prefill,
      theme: { color: "#4A0E17" },
      handler: async (resp) => {
        if (settled) return;
        settled = true;
        try {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId: params.orderId,
              razorpayOrderId: resp.razorpay_order_id,
              razorpayPaymentId: resp.razorpay_payment_id,
              razorpaySignature: resp.razorpay_signature,
            }),
          });
          const verifyData = (await verifyRes.json()) as {
            verified?: boolean;
            method?: string;
            error?: string;
          };

          if (!verifyRes.ok || !verifyData.verified) {
            resolve({
              status: "failed",
              message:
                verifyData.error ??
                "Payment could not be verified on the server.",
            });
            return;
          }

          resolve({
            status: "paid",
            method: verifyData.method,
            message: "Payment verified and confirmed!",
          });
        } catch {
          resolve({
            status: "error",
            message:
              "Network error while verifying payment. Please check My Orders.",
          });
        }
      },
      modal: {
        ondismiss: async () => {
          if (settled) return;
          settled = true;
          try {
            await fetch("/api/payments/razorpay/failed", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                orderId: params.orderId,
                razorpayOrderId,
                reason: "Payment modal closed before completion.",
              }),
            });
          } catch {
            // Non-blocking
          }
          resolve({
            status: "cancelled",
            message:
              "Payment was cancelled. Your order is saved — you can retry payment anytime without creating a duplicate order.",
          });
        },
      },
    });

    rzp.on("payment.failed", async (failRes) => {
      if (settled) return;
      settled = true;
      const reason =
        failRes.error?.description ?? "Payment failed at Razorpay.";
      try {
        await fetch("/api/payments/razorpay/failed", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: params.orderId,
            razorpayOrderId,
            reason,
          }),
        });
      } catch {
        // Non-blocking
      }
      resolve({
        status: "failed",
        message: `${reason} You can retry payment without creating a duplicate order.`,
      });
    });

    rzp.open();
  });
}
