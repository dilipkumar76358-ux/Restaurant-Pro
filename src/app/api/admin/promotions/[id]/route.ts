import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { authorizeAdminRequest, isValidUuid } from "@/lib/admin-helpers";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid promotion ID." }, { status: 400 });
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
  if (typeof body.title === "string" && body.title.trim().length >= 2)
    updates.title = body.title.trim();
  if (typeof body.description === "string")
    updates.description = body.description.trim();
  if (typeof body.badge_label === "string")
    updates.badge_label = body.badge_label.trim();
  if (body.discount_type === "fixed" || body.discount_type === "percentage")
    updates.discount_type = body.discount_type;
  if (body.discount_value !== undefined) {
    const val = Number(body.discount_value);
    if (Number.isFinite(val) && val >= 0) updates.discount_value = val;
  }
  if (body.starts_at !== undefined) updates.starts_at = body.starts_at || null;
  if (body.ends_at !== undefined) updates.ends_at = body.ends_at || null;

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid permitted fields supplied." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("promotions")
    .update(updates)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/");
  return NextResponse.json({ promotion: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid promotion ID." }, { status: 400 });
  }
  const { searchParams } = new URL(request.url);
  const auth = await authorizeAdminRequest(searchParams.get("restaurantId"), [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  const { data: deleted, error } = await auth.supabase
    .from("promotions")
    .delete()
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("id");

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  if (!deleted || deleted.length === 0) {
    return NextResponse.json({ error: "Promotion not found." }, { status: 404 });
  }
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
