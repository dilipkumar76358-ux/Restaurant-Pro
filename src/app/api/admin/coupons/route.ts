import { NextResponse } from "next/server";
import { authorizeAdminRequest } from "@/lib/admin-helpers";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const auth = await authorizeAdminRequest(searchParams.get("restaurantId"), [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("coupons")
    .select("*")
    .eq("restaurant_id", auth.restaurantId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ coupons: data ?? [] });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const auth = await authorizeAdminRequest(
    typeof body.restaurant_id === "string" ? body.restaurant_id : null,
    ["restaurant_admin", "restaurant_manager"]
  );
  if (!auth.ok) return auth.response;

  const code =
    typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return NextResponse.json(
      { error: "Coupon code must be 3–32 uppercase letters, numbers, _ or -." },
      { status: 400 }
    );
  }

  const discountType = body.discount_type === "fixed" ? "fixed" : "percentage";
  const discountValue = Number(body.discount_value);
  if (!Number.isFinite(discountValue) || discountValue < 0) {
    return NextResponse.json({ error: "Invalid discount value." }, { status: 400 });
  }
  if (discountType === "percentage" && discountValue > 100) {
    return NextResponse.json(
      { error: "Percentage coupon cannot exceed 100%." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("coupons")
    .insert({
      restaurant_id: auth.restaurantId,
      code,
      description: typeof body.description === "string" ? body.description.trim() : "",
      discount_type: discountType,
      discount_value: discountValue,
      min_order_inr: Math.max(0, Math.round(Number(body.min_order_inr) || 0)),
      max_discount_inr:
        body.max_discount_inr !== undefined && body.max_discount_inr !== ""
          ? Math.max(0, Math.round(Number(body.max_discount_inr)))
          : null,
      usage_limit:
        body.usage_limit !== undefined && body.usage_limit !== ""
          ? Math.max(1, Math.round(Number(body.usage_limit)))
          : null,
      starts_at: typeof body.starts_at === "string" && body.starts_at ? body.starts_at : null,
      ends_at: typeof body.ends_at === "string" && body.ends_at ? body.ends_at : null,
      is_active: Boolean(body.is_active),
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ coupon: data }, { status: 201 });
}
