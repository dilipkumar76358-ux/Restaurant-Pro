import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { resolveCurrentTenant } from "@/lib/tenant";
import { validateCheckoutInput } from "@/lib/cart";
import type { CheckoutFormValues, FulfillmentType } from "@/types/restaurant";

/**
 * GET /api/orders
 * Lists authenticated customer's own orders for the active restaurant.
 */
export async function GET() {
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

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("customer_user_id", ctx.userId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ orders: data ?? [] });
}

/**
 * POST /api/orders
 * Creates a live, persisted customer order via the atomic PostgreSQL RPC
 * `place_customer_order` (recomputes all prices strictly from DB, enforces
 * availability, tenant ownership, coupon limits, and idempotency key).
 *
 * Payment remains unpaid (no real payment gateway integrated yet).
 */
export async function POST(request: Request) {
  const rl = checkRateLimit(`orders_create:${getClientIp(request)}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many order attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Live ordering requires Supabase configuration." },
      { status: 503 }
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Please sign in to place your order." },
      { status: 401 }
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json({ error: "Invalid order payload." }, { status: 400 });
  }

  const body = payload as {
    items?: unknown;
    fulfillment?: unknown;
    customer?: Partial<CheckoutFormValues>;
    couponCode?: unknown;
    idempotencyKey?: unknown;
  };

  const fulfillment: FulfillmentType | null =
    body.fulfillment === "delivery" || body.fulfillment === "takeaway"
      ? body.fulfillment
      : null;

  if (!fulfillment) {
    return NextResponse.json(
      { error: "Please choose Delivery or Takeaway." },
      { status: 400 }
    );
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json(
      { error: "Your cart is empty." },
      { status: 400 }
    );
  }

  const customerInput: CheckoutFormValues = {
    customerName:
      typeof body.customer?.customerName === "string"
        ? body.customer.customerName
        : "",
    mobileNumber:
      typeof body.customer?.mobileNumber === "string"
        ? body.customer.mobileNumber
        : "",
    deliveryAddress:
      typeof body.customer?.deliveryAddress === "string"
        ? body.customer.deliveryAddress
        : "",
    instructions:
      typeof body.customer?.instructions === "string"
        ? body.customer.instructions
        : "",
  };

  const fieldCheck = validateCheckoutInput(customerInput, fulfillment);
  if (!fieldCheck.valid) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted fields.",
        fieldErrors: fieldCheck.errors,
      },
      { status: 400 }
    );
  }

  const tenant = await resolveCurrentTenant();
  if (!tenant.restaurant || tenant.isSuspended) {
    return NextResponse.json(
      { error: "This restaurant is not accepting orders right now." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const cleanItems = body.items.map((entry) => {
    const item = entry as { itemId?: unknown; quantity?: unknown };
    return {
      itemId: typeof item.itemId === "string" ? item.itemId.trim() : "",
      quantity: Number(item.quantity),
    };
  });

  const couponCode =
    typeof body.couponCode === "string" ? body.couponCode.trim().toUpperCase() : "";
  const idempotencyKey =
    typeof body.idempotencyKey === "string" && body.idempotencyKey.trim()
      ? body.idempotencyKey.trim().slice(0, 128)
      : null;

  const { data, error } = await supabase.rpc("place_customer_order", {
    p_restaurant_id: tenant.restaurant.id,
    p_items: cleanItems,
    p_fulfillment: fulfillment,
    p_customer_name: customerInput.customerName.trim(),
    p_customer_mobile: fieldCheck.normalizedMobile,
    p_delivery_address:
      fulfillment === "delivery" ? customerInput.deliveryAddress.trim() : "",
    p_instructions: customerInput.instructions.trim(),
    p_coupon_code: couponCode,
    p_idempotency_key: idempotencyKey,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return NextResponse.json(
      { error: "Order could not be created." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      orderId: row.order_id,
      orderRef: row.order_ref,
      subtotalInr: Number(row.subtotal_inr),
      discountInr: Number(row.discount_inr),
      deliveryFeeInr: Number(row.delivery_fee_inr),
      totalInr: Number(row.total_inr),
      duplicate: Boolean(row.duplicate),
      paymentStatus: "unpaid",
    },
    { status: row.duplicate ? 200 : 201 }
  );
}
