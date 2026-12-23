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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const updates: Record<string, unknown> = {};
  if (typeof body.role === "string") {
    if (!ASSIGNABLE_ROLES.has(body.role)) {
      return NextResponse.json({ error: "Invalid staff role." }, { status: 400 });
    }
    updates.role = body.role;
  }
  if (typeof body.is_active === "boolean") {
    updates.is_active = body.is_active;
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid fields." }, { status: 400 });
  }

  const { data, error } = await auth.supabase
    .from("restaurant_staff")
    .update(updates)
    .eq("id", id)
    .select("id, restaurant_id, user_id, role, is_active")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Staff assignment not found." },
      { status: 400 }
    );
  }

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: data.restaurant_id,
    action: "staff.updated",
    entityType: "restaurant_staff",
    entityId: data.id,
    summary: `Updated staff assignment ${data.id} (role=${data.role}, active=${data.is_active}).`,
    metadata: updates,
  });

  return NextResponse.json({ assignment: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  const { data: existing } = await auth.supabase
    .from("restaurant_staff")
    .select("id, restaurant_id")
    .eq("id", id)
    .maybeSingle();

  const { data: deleted, error } = await auth.supabase
    .from("restaurant_staff")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  if (!deleted || deleted.length === 0) {
    return NextResponse.json({ error: "Staff assignment not found." }, { status: 404 });
  }

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: existing?.restaurant_id ?? null,
    action: "staff.removed",
    entityType: "restaurant_staff",
    entityId: id,
    summary: `Removed staff assignment ${id}.`,
  });

  return NextResponse.json({ ok: true });
}
