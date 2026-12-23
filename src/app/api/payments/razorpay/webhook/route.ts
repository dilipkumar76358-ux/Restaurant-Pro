import { NextResponse } from "next/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  getRazorpayWebhookSecret,
  verifyRazorpayWebhookSignature,
} from "@/lib/razorpay";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        error_description?: string | null;
      };
    };
    refund?: {
      entity?: {
        id?: string;
        payment_id?: string;
        amount?: number;
      };
    };
  };
}

/**
 * POST /api/payments/razorpay/webhook
 * Server-to-server Razorpay webhook handler.
 * Verifies X-Razorpay-Signature against RAZORPAY_WEBHOOK_SECRET using the raw body
 * and updates order_payments + orders idempotently via SUPABASE_SERVICE_ROLE_KEY.
 */
export async function POST(request: Request) {
  const webhookSecret = getRazorpayWebhookSecret();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Razorpay webhook secret is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("x-razorpay-signature")?.trim() ?? "";
  if (!signature) {
    return NextResponse.json(
      { error: "Missing Razorpay webhook signature." },
      { status: 401 }
    );
  }

  const rawBody = await request.text();
  const isValid = verifyRazorpayWebhookSignature({
    rawBody,
    signature,
    webhookSecret,
  });

  if (!isValid) {
    return NextResponse.json(
      { error: "Invalid Razorpay webhook signature." },
      { status: 401 }
    );
  }

  let body: RazorpayWebhookPayload;
  try {
    body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Invalid webhook JSON." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: "Supabase service-role client is not configured for webhooks." },
      { status: 503 }
    );
  }

  const event = body.event ?? "";
  const paymentEntity = body.payload?.payment?.entity;

  if (event === "payment.captured" && paymentEntity?.order_id && paymentEntity.id) {
    const gatewayOrderId = paymentEntity.order_id;
    const gatewayPaymentId = paymentEntity.id;
    const amountPaise = Number(paymentEntity.amount ?? 0);
    const method = (paymentEntity.method ?? "razorpay").toLowerCase();

    const { data: order } = await admin
      .from("orders")
      .select("id, total_inr, payment_status")
      .eq("payment_gateway_order_id", gatewayOrderId)
      .maybeSingle();

    if (!order) {
      return NextResponse.json({ received: true, ignored: "order_not_found" });
    }

    if (order.payment_status === "paid") {
      return NextResponse.json({ received: true, duplicate: true });
    }

    if (
      paymentEntity.currency !== "INR" ||
      amountPaise !== Math.round(Number(order.total_inr) * 100)
    ) {
      return NextResponse.json(
        { error: "Webhook payment amount mismatch." },
        { status: 400 }
      );
    }

    const nowIso = new Date().toISOString();

    await admin
      .from("order_payments")
      .update({
        gateway_payment_id: gatewayPaymentId,
        method,
        status: "paid",
        failure_reason: "",
        verified_at: nowIso,
      })
      .eq("gateway_order_id", gatewayOrderId)
      .eq("order_id", order.id);

    await admin
      .from("orders")
      .update({
        payment_status: "paid",
        paid_amount_inr: order.total_inr,
        payment_method: method,
        payment_transaction_id: gatewayPaymentId,
        payment_failed_reason: "",
        payment_verified_at: nowIso,
      })
      .eq("id", order.id);

    return NextResponse.json({ received: true, status: "paid" });
  }

  if (event === "payment.failed" && paymentEntity?.order_id) {
    const gatewayOrderId = paymentEntity.order_id;
    const reason = (
      paymentEntity.error_description || "Payment failed at Razorpay."
    ).slice(0, 300);

    const { data: order } = await admin
      .from("orders")
      .select("id, payment_status")
      .eq("payment_gateway_order_id", gatewayOrderId)
      .maybeSingle();

    if (order && order.payment_status !== "paid") {
      await admin
        .from("order_payments")
        .update({ status: "failed", failure_reason: reason })
        .eq("gateway_order_id", gatewayOrderId)
        .eq("order_id", order.id)
        .neq("status", "paid");

      await admin
        .from("orders")
        .update({
          payment_status: "failed",
          payment_failed_reason: reason,
        })
        .eq("id", order.id)
        .neq("payment_status", "paid");
    }

    return NextResponse.json({ received: true, status: "failed" });
  }

  if (event === "refund.processed" && body.payload?.refund?.entity?.payment_id) {
    const paymentId = body.payload.refund.entity.payment_id;
    await admin
      .from("order_payments")
      .update({ status: "refunded" })
      .eq("gateway_payment_id", paymentId);

    await admin
      .from("orders")
      .update({ payment_status: "refunded" })
      .eq("payment_transaction_id", paymentId);

    return NextResponse.json({ received: true, status: "refunded" });
  }

  return NextResponse.json({ received: true });
}
