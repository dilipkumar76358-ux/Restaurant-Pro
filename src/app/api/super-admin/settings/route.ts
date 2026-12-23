import { NextResponse } from "next/server";
import {
  authorizeSuperAdminRequest,
  logAdminAuditEvent,
} from "@/lib/admin-helpers";

export async function GET() {
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  const { data, error } = await auth.supabase
    .from("platform_settings")
    .select("*")
    .eq("key", "default")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.json({ settings: data });
}

export async function PATCH(request: Request) {
  const auth = await authorizeSuperAdminRequest();
  if (!auth.ok) return auth.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const updates: Record<string, unknown> = { key: "default" };
  if (typeof body.platform_name === "string" && body.platform_name.trim()) {
    updates.platform_name = body.platform_name.trim();
  }
  if (typeof body.base_domain === "string" && body.base_domain.trim()) {
    updates.base_domain = body.base_domain.trim().toLowerCase();
  }
  if (typeof body.support_email === "string") {
    updates.support_email = body.support_email.trim();
  }
  if (typeof body.default_plan_tier === "string" && body.default_plan_tier.trim()) {
    updates.default_plan_tier = body.default_plan_tier.trim();
  }
  if (typeof body.allow_new_restaurant_onboarding === "boolean") {
    updates.allow_new_restaurant_onboarding = body.allow_new_restaurant_onboarding;
  }
  if (typeof body.maintenance_mode === "boolean") {
    updates.maintenance_mode = body.maintenance_mode;
  }
  if (typeof body.announcement_text === "string") {
    updates.announcement_text = body.announcement_text.trim();
  }

  const { data, error } = await auth.supabase
    .from("platform_settings")
    .upsert(updates, { onConflict: "key" })
    .select("*")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: null,
    action: "platform.settings_updated",
    entityType: "platform_settings",
    entityId: "default",
    summary: "Updated global platform settings.",
    metadata: updates,
  });

  return NextResponse.json({ settings: data });
}
