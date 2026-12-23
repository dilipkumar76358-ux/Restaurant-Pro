import { NextResponse } from "next/server";
import {
  calculateCartTotals,
  validateCheckoutInput,
  validateServerCartLines,
} from "@/lib/cart";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import type {
  CheckoutFormValues,
  DemoOrderReceipt,
  FulfillmentType,
} from "@/types/restaurant";

/**
 * Server-side DEMO order validation endpoint.
 *
 * Recomputes all prices, subtotals, delivery fees, and totals strictly from
 * authoritative server menu data (never trusting client prices or totals),
 * validates quantities, availability, and customer fields.
 *
 * IMPORTANT: Does NOT store orders, does NOT process payments, and does NOT
 * transmit anything to Pista House.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit(`orders_validate:${getClientIp(request)}`, 25, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many validation requests. Please wait a moment and retry." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let payload: unknown;

  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  if (!payload || typeof payload !== "object") {
    return NextResponse.json(
      { error: "Invalid order request payload." },
      { status: 400 }
    );
  }

  const body = payload as {
    items?: unknown;
    fulfillment?: unknown;
    customer?: Partial<CheckoutFormValues>;
  };

  const fulfillment: FulfillmentType | null =
    body.fulfillment === "delivery" || body.fulfillment === "takeaway"
      ? body.fulfillment
      : null;

  if (!fulfillment) {
    return NextResponse.json(
      { error: "Please choose either Delivery or Takeaway." },
      { status: 400 }
    );
  }

  const cartCheck = validateServerCartLines(body.items);
  if (!cartCheck.valid) {
    return NextResponse.json({ error: cartCheck.error }, { status: 400 });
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
        error: "Please fix the highlighted fields before submitting.",
        fieldErrors: fieldCheck.errors,
      },
      { status: 400 }
    );
  }

  const totals = calculateCartTotals(cartCheck.items, fulfillment);
  const demoCode = Math.floor(100000 + Math.random() * 900000);

  const receipt: DemoOrderReceipt = {
    demoReference: `DEMO-${demoCode}`,
    validatedAt: new Date().toISOString(),
    transmitted: false,
    fulfillment,
    customer: {
      customerName: customerInput.customerName.trim(),
      mobileNumber: fieldCheck.normalizedMobile,
      deliveryAddress:
        fulfillment === "delivery" ? customerInput.deliveryAddress.trim() : "",
      instructions: customerInput.instructions.trim(),
    },
    items: cartCheck.items.map((entry) => ({
      itemId: entry.item.id,
      name: entry.item.name,
      unitPriceInr: entry.item.priceInr,
      quantity: entry.quantity,
      lineTotalInr: entry.lineTotalInr,
    })),
    totals,
    message:
      "Demo validation completed on the server. No order has been transmitted to Pista House and no payment was processed.",
  };

  return NextResponse.json(receipt, { status: 200 });
}
