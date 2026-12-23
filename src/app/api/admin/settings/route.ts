import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { authorizeAdminRequest } from "@/lib/admin-helpers";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const auth = await authorizeAdminRequest(searchParams.get("restaurantId"), [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("restaurant_settings")
    .select("*")
    .eq("restaurant_id", auth.restaurantId)
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ settings: data });
}

export async function PATCH(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  // Only restaurant_admin or platform_super_admin may modify branch settings
  const auth = await authorizeAdminRequest(
    typeof body.restaurant_id === "string" ? body.restaurant_id : null,
    ["restaurant_admin"]
  );
  if (!auth.ok) return auth.response;

  const updates: Record<string, unknown> = {
    restaurant_id: auth.restaurantId,
  };

  if (typeof body.display_name === "string" && body.display_name.trim()) {
    updates.display_name = body.display_name.trim();
  }
  if (typeof body.tagline === "string") updates.tagline = body.tagline.trim();
  if (typeof body.phone === "string") updates.phone = body.phone.trim();
  if (typeof body.email === "string") updates.email = body.email.trim();
  if (typeof body.address_line_1 === "string") {
    updates.address_line_1 = body.address_line_1.trim();
  }
  if (typeof body.address_line_2 === "string") {
    updates.address_line_2 = body.address_line_2.trim();
  }
  if (Array.isArray(body.opening_hours_json)) {
    updates.opening_hours_json = body.opening_hours_json
      .filter(
        (entry): entry is { days: string; hours: string } =>
          Boolean(entry) &&
          typeof entry.days === "string" &&
          typeof entry.hours === "string"
      )
      .slice(0, 10);
  }
  if (typeof body.delivery_enabled === "boolean") {
    updates.delivery_enabled = body.delivery_enabled;
  }
  if (typeof body.takeaway_enabled === "boolean") {
    updates.takeaway_enabled = body.takeaway_enabled;
  }
  if (body.delivery_fee_inr !== undefined) {
    const fee = Number(body.delivery_fee_inr);
    if (Number.isFinite(fee) && fee >= 0 && fee <= 5000) {
      updates.delivery_fee_inr = Math.round(fee);
    }
  }
  if (typeof body.announcement_text === "string") {
    updates.announcement_text = body.announcement_text.trim();
  }
  if (typeof body.announcement_active === "boolean") {
    updates.announcement_active = body.announcement_active;
  }
  if (typeof body.homepage_intro_title === "string") {
    updates.homepage_intro_title = body.homepage_intro_title.trim();
  }
  if (typeof body.homepage_intro_body === "string") {
    updates.homepage_intro_body = body.homepage_intro_body.trim();
  }
  for (const urlField of [
    "zomato_url",
    "swiggy_url",
    "instagram_url",
    "facebook_url",
  ] as const) {
    if (typeof body[urlField] === "string") {
      const trimmed = (body[urlField] as string).trim();
      if (trimmed === "" || trimmed.startsWith("https://")) {
        updates[urlField] = trimmed.slice(0, 300);
      }
    }
  }
  if (typeof body.cod_enabled === "boolean") {
    updates.cod_enabled = body.cod_enabled;
  }
  if (body.min_order_inr !== undefined) {
    const minOrd = Number(body.min_order_inr);
    if (Number.isFinite(minOrd) && minOrd >= 0 && minOrd <= 50000) {
      updates.min_order_inr = Math.round(minOrd);
    }
  }
  if (body.estimated_prep_minutes !== undefined) {
    const prep = Number(body.estimated_prep_minutes);
    if (Number.isFinite(prep) && prep >= 5 && prep <= 180) {
      updates.estimated_prep_minutes = Math.round(prep);
    }
  }
  if (typeof body.delivery_areas_note === "string") {
    updates.delivery_areas_note = body.delivery_areas_note.trim().slice(0, 300);
  }

  const { data, error } = await auth.supabase
    .from("restaurant_settings")
    .upsert(updates, { onConflict: "restaurant_id" })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/");
  revalidatePath("/menu");
  revalidatePath("/order-online");
  revalidatePath("/contact");
  return NextResponse.json({ settings: data });
}
