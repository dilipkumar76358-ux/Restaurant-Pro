import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { authorizeAdminRequest, slugify } from "@/lib/admin-helpers";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const restaurantId = searchParams.get("restaurantId");

  const auth = await authorizeAdminRequest(restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
    "kitchen_staff",
  ]);
  if (!auth.ok) return auth.response;

  const [categoriesRes, itemsRes] = await Promise.all([
    auth.supabase
      .from("menu_categories")
      .select("*")
      .eq("restaurant_id", auth.restaurantId)
      .order("sort_order", { ascending: true }),
    auth.supabase
      .from("menu_items")
      .select("*")
      .eq("restaurant_id", auth.restaurantId)
      .order("sort_order", { ascending: true }),
  ]);

  if (categoriesRes.error) {
    return NextResponse.json(
      { error: categoriesRes.error.message },
      { status: 400 }
    );
  }
  if (itemsRes.error) {
    return NextResponse.json({ error: itemsRes.error.message }, { status: 400 });
  }

  return NextResponse.json({
    restaurantId: auth.restaurantId,
    categories: categoriesRes.data ?? [],
    items: itemsRes.data ?? [],
  });
}

export async function POST(request: Request) {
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
  ]);
  if (!auth.ok) return auth.response;

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const categoryId = typeof body.category_id === "string" ? body.category_id : "";
  const priceInr = Number(body.price_inr);
  const dietary = body.dietary === "non-veg" ? "non-veg" : "veg";
  const availability =
    body.availability === "limited" || body.availability === "unavailable"
      ? body.availability
      : "available";

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Item name must be at least 2 characters." },
      { status: 400 }
    );
  }
  if (!categoryId) {
    return NextResponse.json(
      { error: "Please select a category." },
      { status: 400 }
    );
  }
  if (!Number.isFinite(priceInr) || priceInr < 0 || priceInr > 100000) {
    return NextResponse.json(
      { error: "Price must be a valid INR amount (0–100000)." },
      { status: 400 }
    );
  }

  const slug =
    (typeof body.slug === "string" && slugify(body.slug)) ||
    `${slugify(name)}-${Date.now().toString(36).slice(-4)}`;

  const payload = {
    restaurant_id: auth.restaurantId,
    category_id: categoryId,
    slug,
    name,
    description: typeof body.description === "string" ? body.description.trim() : "",
    long_description:
      typeof body.long_description === "string" ? body.long_description.trim() : "",
    price_inr: Math.round(priceInr),
    dietary,
    availability,
    spice_level:
      body.spice_level === 1 || body.spice_level === 2 || body.spice_level === 3
        ? body.spice_level
        : null,
    portion_size:
      typeof body.portion_size === "string" ? body.portion_size.trim() : "",
    serving_note:
      typeof body.serving_note === "string" ? body.serving_note.trim() : "",
    image_url: typeof body.image_url === "string" ? body.image_url.trim() : "",
    is_popular: Boolean(body.is_popular),
    is_signature: Boolean(body.is_signature),
    is_published: Boolean(body.is_published),
    is_active: body.is_active !== false,
    sort_order: Number.isFinite(Number(body.sort_order))
      ? Math.round(Number(body.sort_order))
      : 0,
  };

  const { data, error } = await auth.supabase
    .from("menu_items")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  revalidatePath("/menu");
  revalidatePath("/");
  return NextResponse.json({ item: data }, { status: 201 });
}
