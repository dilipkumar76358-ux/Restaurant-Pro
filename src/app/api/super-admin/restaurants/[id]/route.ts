import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  authorizeSuperAdminRequest,
  logAdminAuditEvent,
  slugify,
} from "@/lib/admin-helpers";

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
  if (typeof body.name === "string" && body.name.trim().length >= 2) {
    updates.name = body.name.trim();
  }
  if (typeof body.city === "string" && body.city.trim()) {
    updates.city = body.city.trim();
  }
  if (typeof body.state === "string" && body.state.trim()) {
    updates.state = body.state.trim();
  }
  if (typeof body.contact_email === "string") {
    updates.contact_email = body.contact_email.trim();
  }
  if (typeof body.contact_phone === "string") {
    updates.contact_phone = body.contact_phone.trim();
  }
  if (typeof body.plan_tier === "string" && body.plan_tier.trim()) {
    updates.plan_tier = body.plan_tier.trim();
  }
  if (typeof body.subdomain === "string") {
    updates.subdomain = body.subdomain.trim() ? slugify(body.subdomain) : null;
  }
  if (typeof body.primary_domain === "string") {
    updates.primary_domain = body.primary_domain.trim()
      ? body.primary_domain.trim().toLowerCase()
      : null;
  }
  if (
    body.status === "active" ||
    body.status === "onboarding" ||
    body.status === "suspended"
  ) {
    updates.status = body.status;
    updates.is_active = body.status === "active";
  }
  if (typeof body.suspended_reason === "string") {
    updates.suspended_reason = body.suspended_reason.trim();
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid update fields supplied." },
      { status: 400 }
    );
  }

  const { data, error } = await auth.supabase
    .from("restaurants")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Restaurant not found." },
      { status: 400 }
    );
  }

  const action =
    updates.status === "suspended"
      ? "restaurant.suspended"
      : updates.status === "active"
        ? "restaurant.activated"
        : "restaurant.updated";

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: data.id,
    action,
    entityType: "restaurant",
    entityId: data.id,
    summary:
      action === "restaurant.suspended"
        ? `Suspended restaurant "${data.name}".`
        : action === "restaurant.activated"
          ? `Activated restaurant "${data.name}".`
          : `Updated restaurant details for "${data.name}".`,
    metadata: updates,
  });

  revalidatePath("/");
  revalidatePath("/menu");
  return NextResponse.json({ restaurant: data });
}
