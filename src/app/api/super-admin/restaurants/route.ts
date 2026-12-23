import { NextResponse } from "next/server";
import {
  authorizeSuperAdminRequest,
  logAdminAuditEvent,
  slugify,
} from "@/lib/admin-helpers";

const DEFAULT_STARTER_CATEGORIES = [
  "Biryani",
  "Starters",
  "Kebabs",
  "Curries",
  "Indian Breads",
  "Desserts",
  "Beverages",
];

export async function GET() {
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  const [restRes, itemsRes, staffRes] = await Promise.all([
    auth.supabase.from("restaurants").select("*").order("created_at", { ascending: false }),
    auth.supabase.from("menu_items").select("restaurant_id"),
    auth.supabase.from("restaurant_staff").select("restaurant_id").eq("is_active", true),
  ]);

  if (restRes.error) {
    return NextResponse.json({ error: restRes.error.message }, { status: 400 });
  }

  const itemCounts = new Map<string, number>();
  for (const row of itemsRes.data ?? []) {
    itemCounts.set(row.restaurant_id, (itemCounts.get(row.restaurant_id) ?? 0) + 1);
  }
  const staffCounts = new Map<string, number>();
  for (const row of staffRes.data ?? []) {
    staffCounts.set(row.restaurant_id, (staffCounts.get(row.restaurant_id) ?? 0) + 1);
  }

  const restaurants = (restRes.data ?? []).map((r) => ({
    ...r,
    status: r.status ?? (r.is_active ? "active" : "suspended"),
    menu_item_count: itemCounts.get(r.id) ?? 0,
    staff_count: staffCounts.get(r.id) ?? 0,
  }));

  return NextResponse.json({ restaurants });
}

export async function POST(request: Request) {
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const city = typeof body.city === "string" ? body.city.trim() : "";
  const state = typeof body.state === "string" ? body.state.trim() : "";
  const country =
    typeof body.country === "string" && body.country.trim()
      ? body.country.trim()
      : "India";
  const slug =
    (typeof body.slug === "string" && slugify(body.slug)) || slugify(name);
  const subdomain =
    typeof body.subdomain === "string" && body.subdomain.trim()
      ? slugify(body.subdomain)
      : slug;
  const primaryDomain =
    typeof body.primary_domain === "string" && body.primary_domain.trim()
      ? body.primary_domain.trim().toLowerCase()
      : null;
  const status =
    body.status === "onboarding" || body.status === "suspended"
      ? body.status
      : "active";
  const planTier =
    typeof body.plan_tier === "string" && body.plan_tier.trim()
      ? body.plan_tier.trim()
      : "standard";

  if (name.length < 2) {
    return NextResponse.json(
      { error: "Restaurant name must be at least 2 characters." },
      { status: 400 }
    );
  }
  if (!city || !state) {
    return NextResponse.json(
      { error: "City and state are required." },
      { status: 400 }
    );
  }
  if (!slug) {
    return NextResponse.json(
      { error: "A valid URL slug is required." },
      { status: 400 }
    );
  }

  const { data: created, error: createError } = await auth.supabase
    .from("restaurants")
    .insert({
      name,
      slug,
      city,
      state,
      country,
      subdomain,
      primary_domain: primaryDomain,
      status,
      is_active: status === "active",
      plan_tier: planTier,
      contact_email:
        typeof body.contact_email === "string" ? body.contact_email.trim() : "",
      contact_phone:
        typeof body.contact_phone === "string" ? body.contact_phone.trim() : "",
    })
    .select("*")
    .single();

  if (createError || !created) {
    return NextResponse.json(
      { error: createError?.message ?? "Could not create restaurant." },
      { status: 400 }
    );
  }

  // Provision default restaurant_settings row
  await auth.supabase.from("restaurant_settings").upsert(
    {
      restaurant_id: created.id,
      display_name: name,
      tagline: `Authentic dining in ${city}`,
      email:
        typeof body.contact_email === "string" ? body.contact_email.trim() : "",
      phone:
        typeof body.contact_phone === "string" ? body.contact_phone.trim() : "",
      address_line_2: `${city}, ${state}, ${country}`,
      delivery_enabled: true,
      takeaway_enabled: true,
      delivery_fee_inr: 40,
    },
    { onConflict: "restaurant_id" }
  );

  // Optionally provision starter menu categories
  if (body.create_starter_categories !== false) {
    await auth.supabase.from("menu_categories").insert(
      DEFAULT_STARTER_CATEGORIES.map((catName, idx) => ({
        restaurant_id: created.id,
        slug: slugify(catName),
        name: catName,
        sort_order: idx + 1,
        is_active: true,
      }))
    );
  }

  // Register custom primary domain record if supplied
  if (primaryDomain) {
    await auth.supabase.from("restaurant_domains").insert({
      restaurant_id: created.id,
      hostname: primaryDomain,
      is_primary: true,
      is_verified: false,
    });
  }

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: created.id,
    action: "restaurant.created",
    entityType: "restaurant",
    entityId: created.id,
    summary: `Created restaurant "${name}" (${city}, ${state}) with status "${status}".`,
    metadata: { slug, subdomain, plan_tier: planTier },
  });

  return NextResponse.json(
    {
      restaurant: {
        ...created,
        menu_item_count: 0,
        staff_count: 0,
      },
    },
    { status: 201 }
  );
}
