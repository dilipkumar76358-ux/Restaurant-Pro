import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { isValidUuid } from "@/lib/admin-helpers";
import {
  createRazorpayGatewayOrder,
  getRazorpayServerEnv,
} from "@/lib/razorpay";

/**
 * POST /api/payments/razorpay/create-order
 * Creates a Razorpay Gateway Order strictly from the verified database order total.
 * Never trusts client-submitted amounts and never exposes RAZORPAY_KEY_SECRET.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit(`rzp_create:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many payment attempts. Please wait a moment." },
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
      { error: "Razorpay test/live keys are not configured on the server." },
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

  let body: { orderId?: unknown };
  try {
    body = (await request.json()) as { orderId?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  if (!isValidUuid(orderId)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select(
      "id, restaurant_id, order_ref, total_inr, status, payment_status, customer_name, customer_mobile"
    )
    .eq("id", orderId)
    .eq("customer_user_id", ctx.userId)
    .maybeSingle();

  if (orderError) {
    return NextResponse.json({ error: orderError.message }, { status: 400 });
  }

  if (!order) {
    return NextResponse.json(
      { error: "Order not found for your account." },
      { status: 404 }
    );
  }

  if (order.payment_status === "paid") {
    return NextResponse.json(
      { error: "This order has already been paid." },
      { status: 409 }
    );
  }

  if (order.status === "cancelled") {
    return NextResponse.json(
      { error: "Cancelled orders cannot be paid." },
      { status: 400 }
    );
  }

  const amountPaise = Math.round(Number(order.total_inr) * 100);
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    return NextResponse.json(
      { error: "Order total must be greater than ₹0 for online payment." },
      { status: 400 }
    );
  }

  try {
    const gatewayOrder = await createRazorpayGatewayOrder({
      amountPaise,
      receipt: order.order_ref,
      notes: {
        order_id: order.id,
        order_ref: order.order_ref,
        restaurant_id: order.restaurant_id,
      },
    });

    const { error: rpcError } = await supabase.rpc(
      "create_razorpay_payment_attempt",
      {
        p_order_id: order.id,
        p_gateway_order_id: gatewayOrder.id,
        p_amount_paise: gatewayOrder.amount,
      }
    );

    if (rpcError) {
      return NextResponse.json({ error: rpcError.message }, { status: 400 });
    }

    return NextResponse.json({
      keyId: rzpEnv.keyId,
      razorpayOrderId: gatewayOrder.id,
      amountPaise: gatewayOrder.amount,
      currency: gatewayOrder.currency,
      orderRef: order.order_ref,
      prefill: {
        name: order.customer_name,
        contact: order.customer_mobile,
        email: ctx.email,
      },
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Unable to initialize Razorpay payment.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
