import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { isValidUuid } from "@/lib/admin-helpers";
import {
  fetchRazorpayPayment,
  getRazorpayServerEnv,
  verifyRazorpayPaymentSignature,
} from "@/lib/razorpay";

/**
 * POST /api/payments/razorpay/verify
 * Verifies HMAC-SHA256 Razorpay signature AND fetches authoritative payment
 * details from Razorpay API (amount, currency, status, method) before marking
 * the Supabase order as paid.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit(`rzp_verify:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const rzpEnv = getRazorpayServerEnv();
  if (!rzpEnv) {
    return NextResponse.json(
      { error: "Razorpay credentials are not configured." },
      { status: 503 }
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: {
    orderId?: unknown;
    razorpayOrderId?: unknown;
    razorpayPaymentId?: unknown;
    razorpaySignature?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const razorpayOrderId =
    typeof body.razorpayOrderId === "string" ? body.razorpayOrderId.trim() : "";
  const razorpayPaymentId =
    typeof body.razorpayPaymentId === "string"
      ? body.razorpayPaymentId.trim()
      : "";
  const razorpaySignature =
    typeof body.razorpaySignature === "string"
      ? body.razorpaySignature.trim()
      : "";

  if (
    !isValidUuid(orderId) ||
    !razorpayOrderId ||
    !razorpayPaymentId ||
    !razorpaySignature
  ) {
    return NextResponse.json(
      { error: "Missing or invalid Razorpay verification parameters." },
      { status: 400 }
    );
  }

  const signatureValid = verifyRazorpayPaymentSignature({
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    keySecret: rzpEnv.keySecret,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { error: "Invalid Razorpay payment signature." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: order } = await supabase
    .from("orders")
    .select("id, total_inr, payment_status, payment_gateway_order_id")
    .eq("id", orderId)
    .eq("customer_user_id", ctx.userId)
    .maybeSingle();

  if (!order) {
    return NextResponse.json(
      { error: "Order not found for your account." },
      { status: 404 }
    );
  }

  if (order.payment_status === "paid") {
    return NextResponse.json({
      verified: true,
      alreadyPaid: true,
      orderId: order.id,
      paymentStatus: "paid",
    });
  }

  if (
    order.payment_gateway_order_id &&
    order.payment_gateway_order_id !== razorpayOrderId
  ) {
    return NextResponse.json(
      { error: "Gateway order ID does not match this order." },
      { status: 400 }
    );
  }

  try {
    const gatewayPayment = await fetchRazorpayPayment(razorpayPaymentId);

    if (gatewayPayment.order_id !== razorpayOrderId) {
      return NextResponse.json(
        { error: "Payment order mismatch." },
        { status: 400 }
      );
    }

    if (gatewayPayment.currency !== "INR") {
      return NextResponse.json(
        { error: "Invalid payment currency." },
        { status: 400 }
      );
    }

    const expectedPaise = Math.round(Number(order.total_inr) * 100);
    if (gatewayPayment.amount !== expectedPaise) {
      return NextResponse.json(
        { error: "Payment amount does not match the order total." },
        { status: 400 }
      );
    }

    if (
      gatewayPayment.status !== "captured" &&
      gatewayPayment.status !== "authorized"
    ) {
      return NextResponse.json(
        { error: `Payment is in '${gatewayPayment.status}' state and not completed.` },
        { status: 400 }
      );
    }

    const method = (gatewayPayment.method ?? "razorpay").toLowerCase();

    const { data: rpcRows, error: rpcError } = await supabase.rpc(
      "confirm_razorpay_payment",
      {
        p_order_id: order.id,
        p_gateway_order_id: razorpayOrderId,
        p_gateway_payment_id: razorpayPaymentId,
        p_amount_paise: gatewayPayment.amount,
        p_method: method,
      }
    );

    if (rpcError) {
      return NextResponse.json({ error: rpcError.message }, { status: 400 });
    }

    const row = Array.isArray(rpcRows) ? rpcRows[0] : rpcRows;

    return NextResponse.json({
      verified: true,
      alreadyPaid: Boolean(row?.already_paid),
      orderId: order.id,
      orderRef: row?.order_ref,
      paymentStatus: "paid",
      method,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to verify Razorpay payment.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
