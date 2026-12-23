import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { authorizeAdminRequest, isValidUuid } from "@/lib/admin-helpers";
import { hasRestaurantAccess } from "@/lib/supabase/auth";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid menu item ID." }, { status: 400 });
  }
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const restaurantId =
    typeof body.restaurant_id === "string" ? body.restaurant_id : null;

  const auth = await authorizeAdminRequest(restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
    "kitchen_staff",
  ]);
  if (!auth.ok) return auth.response;

  const canFullEdit = hasRestaurantAccess(auth.ctx, auth.restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
  ]);

  const updates: Record<string, unknown> = {};

  if (
    body.availability === "available" ||
    body.availability === "limited" ||
    body.availability === "unavailable"
  ) {
    updates.availability = body.availability;
  }

  // Kitchen staff may only update item availability
  if (canFullEdit) {
    if (typeof body.name === "string" && body.name.trim().length >= 2) {
      updates.name = body.name.trim();
    }
    if (typeof body.category_id === "string" && body.category_id) {
      updates.category_id = body.category_id;
    }
    if (typeof body.description === "string") {
      updates.description = body.description.trim();
    }
    if (typeof body.long_description === "string") {
      updates.long_description = body.long_description.trim();
    }
    if (body.price_inr !== undefined) {
      const price = Number(body.price_inr);
      if (!Number.isFinite(price) || price < 0 || price > 100000) {
        return NextResponse.json(
          { error: "Price must be a valid INR amount (0–100000)." },
          { status: 400 }
        );
      }
      updates.price_inr = Math.round(price);
    }
    if (body.dietary === "veg" || body.dietary === "non-veg") {
      updates.dietary = body.dietary;
    }
    if (
      body.spice_level === null ||
      body.spice_level === 1 ||
      body.spice_level === 2 ||
      body.spice_level === 3
    ) {
      updates.spice_level = body.spice_level;
    }
    if (typeof body.portion_size === "string") {
      updates.portion_size = body.portion_size.trim();
    }
    if (typeof body.serving_note === "string") {
      updates.serving_note = body.serving_note.trim();
    }
    if (typeof body.image_url === "string") {
      updates.image_url = body.image_url.trim();
    }
    if (typeof body.is_published === "boolean") {
      updates.is_published = body.is_published;
    }
    if (typeof body.is_active === "boolean") {
      updates.is_active = body.is_active;
    }
    if (typeof body.is_popular === "boolean") {
      updates.is_popular = body.is_popular;
    }
    if (typeof body.is_signature === "boolean") {
      updates.is_signature = body.is_signature;
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid permitted fields supplied." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("menu_items")
    .update(updates)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePath("/menu");
  revalidatePath("/");
  return NextResponse.json({ item: data });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid menu item ID." }, { status: 400 });
  }
  const { searchParams } = new URL(request.url);
  const restaurantId = searchParams.get("restaurantId");

  const auth = await authorizeAdminRequest(restaurantId, ["restaurant_admin"]);
  if (!auth.ok) return auth.response;

  const { data: deleted, error } = await auth.supabase
    .from("menu_items")
    .delete()
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!deleted || deleted.length === 0) {
    return NextResponse.json({ error: "Menu item not found." }, { status: 404 });
  }

  revalidatePath("/menu");
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
