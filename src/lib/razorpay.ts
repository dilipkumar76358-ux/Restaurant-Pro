import crypto from "crypto";

export interface RazorpayEnv {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
}

/**
 * Reads Razorpay server credentials strictly on the server.
 * Never import this file from Client Components.
 */
export function getRazorpayServerEnv(): {
  keyId: string;
  keySecret: string;
} | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) {
    return null;
  }
  return { keyId, keySecret };
}

export function getRazorpayWebhookSecret(): string | null {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  return secret || null;
}

export function isRazorpayConfigured(): boolean {
  return getRazorpayServerEnv() !== null;
}

/**
 * Verifies the HMAC-SHA256 signature returned by Razorpay Checkout:
 * signature === HMAC_SHA256(razorpay_order_id + "|" + razorpay_payment_id, keySecret)
 */
export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  keySecret: string;
}): boolean {
  const payload = `${params.razorpayOrderId}|${params.razorpayPaymentId}`;
  const expected = crypto
    .createHmac("sha256", params.keySecret)
    .update(payload)
    .digest("hex");

  const actualBuf = Buffer.from(params.razorpaySignature.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Verifies Razorpay Webhook signature against the raw request body string.
 */
export function verifyRazorpayWebhookSignature(params: {
  rawBody: string;
  signature: string;
  webhookSecret: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", params.webhookSecret)
    .update(params.rawBody)
    .digest("hex");

  const actualBuf = Buffer.from(params.signature.trim(), "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");

  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export interface RazorpayOrderApiResponse {
  id: string;
  amount: number;
  currency: string;
  receipt: string;
  status: string;
}

export interface RazorpayPaymentApiResponse {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  status: string;
  method?: string;
  captured?: boolean;
  error_description?: string | null;
}

function buildBasicAuthHeader(keyId: string, keySecret: string): string {
  return `Basic ${Buffer.from(`${keyId}:${keySecret}`).toString("base64")}`;
}

export async function createRazorpayGatewayOrder(params: {
  amountPaise: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<RazorpayOrderApiResponse> {
  const env = getRazorpayServerEnv();
  if (!env) {
    throw new Error("Razorpay credentials are not configured.");
  }

  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: buildBasicAuthHeader(env.keyId, env.keySecret),
    },
    body: JSON.stringify({
      amount: params.amountPaise,
      currency: "INR",
      receipt: params.receipt.slice(0, 40),
      payment_capture: 1,
      notes: params.notes ?? {},
    }),
  });

  const json = (await response.json()) as RazorpayOrderApiResponse & {
    error?: { description?: string };
  };

  if (!response.ok || !json.id) {
    throw new Error(
      json.error?.description ?? "Failed to create Razorpay order."
    );
  }

  return json;
}

export async function fetchRazorpayPayment(
  paymentId: string
): Promise<RazorpayPaymentApiResponse> {
  const env = getRazorpayServerEnv();
  if (!env) {
    throw new Error("Razorpay credentials are not configured.");
  }

  const response = await fetch(
    `https://api.razorpay.com/v1/payments/${encodeURIComponent(paymentId)}`,
    {
      method: "GET",
      headers: {
        Authorization: buildBasicAuthHeader(env.keyId, env.keySecret),
      },
      cache: "no-store",
    }
  );

  const json = (await response.json()) as RazorpayPaymentApiResponse & {
    error?: { description?: string };
  };

  if (!response.ok || !json.id) {
    throw new Error(
      json.error?.description ?? "Failed to verify payment with Razorpay."
    );
  }

  return json;
}
