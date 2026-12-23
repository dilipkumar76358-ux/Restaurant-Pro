import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { resolveCurrentTenant } from "@/lib/tenant";

export async function POST(request: Request) {
  const rl = checkRateLimit(`coupon_preview:${getClientIp(request)}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many coupon attempts. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Coupons require live Supabase configuration." },
      { status: 503 }
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Please sign in to apply a coupon code." },
      { status: 401 }
    );
  }

  let body: { code?: unknown; subtotalInr?: unknown };
  try {
    body = (await request.json()) as { code?: unknown; subtotalInr?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  const subtotalInr = Math.max(0, Math.floor(Number(body.subtotalInr) || 0));

  if (!code) {
    return NextResponse.json({ error: "Enter a coupon code." }, { status: 400 });
  }

  const tenant = await resolveCurrentTenant();
  if (!tenant.restaurant || tenant.isSuspended) {
    return NextResponse.json(
      { error: "Restaurant is not active." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data, error } = await supabase.rpc("preview_coupon_discount", {
    p_restaurant_id: tenant.restaurant.id,
    p_coupon_code: code,
    p_subtotal_inr: subtotalInr,
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || !row.valid) {
    return NextResponse.json(
      { valid: false, discountInr: 0, error: row?.message ?? "Invalid coupon code." },
      { status: 400 }
    );
  }

  return NextResponse.json({
    valid: true,
    code,
    discountInr: Number(row.discount_inr) || 0,
    message: row.message,
  });
}
