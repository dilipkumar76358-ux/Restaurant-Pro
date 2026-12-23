import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { isValidUuid } from "@/lib/admin-helpers";

/**
 * POST /api/payments/razorpay/failed
 * Records a failed or cancelled Razorpay attempt so the customer can retry
 * cleanly without creating a duplicate order.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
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
    reason?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  const razorpayOrderId =
    typeof body.razorpayOrderId === "string" ? body.razorpayOrderId.trim() : "";
  const reason =
    typeof body.reason === "string" && body.reason.trim()
      ? body.reason.trim()
      : "Payment cancelled or failed.";

  if (!isValidUuid(orderId) || !razorpayOrderId) {
    return NextResponse.json(
      { error: "Invalid payment failure payload." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { error } = await supabase.rpc("record_razorpay_payment_failure", {
    p_order_id: orderId,
    p_gateway_order_id: razorpayOrderId,
    p_reason: reason,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ ok: true, paymentStatus: "failed" });
}
