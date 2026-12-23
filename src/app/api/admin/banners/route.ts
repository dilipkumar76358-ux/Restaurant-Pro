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
    .from("homepage_banners")
    .select("*")
    .eq("restaurant_id", auth.restaurantId)
    .order("sort_order", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ banners: data ?? [] });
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
  if (title.length < 2) {
    return NextResponse.json({ error: "Banner title is required." }, { status: 400 });
  }

  const ctaHref =
    typeof body.cta_href === "string" &&
    (body.cta_href.startsWith("/") || body.cta_href.startsWith("https://"))
      ? body.cta_href.trim()
      : "/menu";

  const { data, error } = await auth.supabase
    .from("homepage_banners")
    .insert({
      restaurant_id: auth.restaurantId,
      title,
      subtitle: typeof body.subtitle === "string" ? body.subtitle.trim() : "",
      cta_label:
        typeof body.cta_label === "string" && body.cta_label.trim()
          ? body.cta_label.trim()
          : "Explore Menu",
      cta_href: ctaHref,
      image_url: typeof body.image_url === "string" ? body.image_url.trim() : "",
      starts_at: typeof body.starts_at === "string" && body.starts_at ? body.starts_at : null,
      ends_at: typeof body.ends_at === "string" && body.ends_at ? body.ends_at : null,
      sort_order: Number.isFinite(Number(body.sort_order))
        ? Math.round(Number(body.sort_order))
        : 0,
      is_active: Boolean(body.is_active),
    })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  revalidatePath("/");
  return NextResponse.json({ banner: data }, { status: 201 });
}
