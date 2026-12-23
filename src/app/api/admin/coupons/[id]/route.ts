import { NextResponse } from "next/server";
import { authorizeAdminRequest, isValidUuid } from "@/lib/admin-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid coupon ID." }, { status: 400 });
  }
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

  const updates: Record<string, unknown> = {};
  if (typeof body.is_active === "boolean") updates.is_active = body.is_active;
  if (typeof body.description === "string")
    updates.description = body.description.trim();
  if (body.starts_at !== undefined) updates.starts_at = body.starts_at || null;
  if (body.ends_at !== undefined) updates.ends_at = body.ends_at || null;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid permitted fields supplied." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("coupons")
    .update(updates)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ coupon: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid coupon ID." }, { status: 400 });
  }
  const { searchParams } = new URL(request.url);
  const auth = await authorizeAdminRequest(searchParams.get("restaurantId"), [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  const { data: deleted, error } = await auth.supabase
    .from("coupons")
    .delete()
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!deleted || deleted.length === 0) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
