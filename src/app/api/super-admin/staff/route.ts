import { NextResponse } from "next/server";
import {
  authorizeSuperAdminRequest,
  logAdminAuditEvent,
} from "@/lib/admin-helpers";

const ASSIGNABLE_ROLES = new Set([
  "restaurant_admin",
  "restaurant_manager",
  "kitchen_staff",
]);

export async function GET() {
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("restaurant_staff")
    .select(
      "id, restaurant_id, user_id, role, is_active, created_at, restaurant:restaurants(id, name, slug, city)"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const userIds = Array.from(new Set((data ?? []).map((r) => r.user_id)));
  const profileById = new Map<string, { email: string; full_name: string }>();

  if (userIds.length > 0) {
    const { data: profiles } = await auth.supabase
      .from("profiles")
      .select("id, email, full_name")
      .in("id", userIds);
    for (const p of profiles ?? []) {
      profileById.set(p.id, { email: p.email, full_name: p.full_name });
    }
  }

  const assignments = (data ?? []).map((row) => ({
    ...row,
    restaurant: Array.isArray(row.restaurant) ? row.restaurant[0] : row.restaurant,
    profile: profileById.get(row.user_id) ?? { email: "Unknown", full_name: "" },
  }));

  return NextResponse.json({ assignments });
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

  const restaurantId =
    typeof body.restaurant_id === "string" ? body.restaurant_id.trim() : "";
  const email =
    typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const role = typeof body.role === "string" ? body.role.trim() : "";

  if (!restaurantId) {
    return NextResponse.json(
      { error: "Please select a restaurant." },
      { status: 400 }
    );
  }
  if (!email) {
    return NextResponse.json(
      { error: "Enter the registered user's email address." },
      { status: 400 }
    );
  }
  // Platform Super Admin can NEVER be granted via this endpoint
  if (!ASSIGNABLE_ROLES.has(role)) {
    return NextResponse.json(
      {
        error:
          "Invalid role. Only restaurant_admin, restaurant_manager, or kitchen_staff can be assigned here.",
      },
      { status: 400 }
    );
  }

  const { data: profile } = await auth.supabase
    .from("profiles")
    .select("id, email, full_name")
    .ilike("email", email)
    .maybeSingle();

  if (!profile) {
    return NextResponse.json(
      {
        error:
          "No registered account found for that email. Ask the user to register at /register first.",
      },
      { status: 404 }
    );
  }

  const { data: assigned, error } = await auth.supabase
    .from("restaurant_staff")
    .upsert(
      {
        restaurant_id: restaurantId,
        user_id: profile.id,
        role,
        is_active: true,
      },
      { onConflict: "restaurant_id,user_id" }
    )
    .select(
      "id, restaurant_id, user_id, role, is_active, created_at, restaurant:restaurants(id, name, slug, city)"
    )
    .single();

  if (error || !assigned) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to assign role." },
      { status: 400 }
    );
  }

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId,
    action: "staff.assigned",
    entityType: "restaurant_staff",
    entityId: assigned.id,
    summary: `Assigned ${profile.email} as ${role}.`,
    metadata: { target_email: profile.email, role },
  });

  return NextResponse.json(
    {
      assignment: {
        ...assigned,
        restaurant: Array.isArray(assigned.restaurant)
          ? assigned.restaurant[0]
          : assigned.restaurant,
        profile: { email: profile.email, full_name: profile.full_name },
      },
    },
    { status: 201 }
  );
}
