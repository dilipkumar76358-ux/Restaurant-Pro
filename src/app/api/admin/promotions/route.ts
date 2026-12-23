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
    .from("promotions")
    .select("*")
    .eq("restaurant_id", auth.restaurantId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ promotions: data ?? [] });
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

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const discountType = body.discount_type === "fixed" ? "fixed" : "percentage";
  const discountValue = Number(body.discount_value);

  if (title.length < 2) {
    return NextResponse.json({ error: "Title is required." }, { status: 400 });
  }
  if (!Number.isFinite(discountValue) || discountValue < 0) {
    return NextResponse.json({ error: "Invalid discount value." }, { status: 400 });
  }
  if (discountType === "percentage" && discountValue > 100) {
    return NextResponse.json(
      { error: "Percentage discount cannot exceed 100%." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("promotions")
    .insert({
      restaurant_id: auth.restaurantId,
      title,
      description: typeof body.description === "string" ? body.description.trim() : "",
      badge_label:
        typeof body.badge_label === "string" && body.badge_label.trim()
          ? body.badge_label.trim()
          : "Festival Offer",
      discount_type: discountType,
      discount_value: discountValue,
      starts_at: typeof body.starts_at === "string" && body.starts_at ? body.starts_at : null,
      ends_at: typeof body.ends_at === "string" && body.ends_at ? body.ends_at : null,
      is_active: Boolean(body.is_active),
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/");
  return NextResponse.json({ promotion: data }, { status: 201 });
}
