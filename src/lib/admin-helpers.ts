import { NextResponse } from "next/server";
import {
  getAuthorizedUserContext,
  hasRestaurantAccess,
} from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export type StaffRoleKey =
  | "restaurant_admin"
  | "restaurant_manager"
  | "kitchen_staff";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(id: string | null | undefined): boolean {
  return typeof id === "string" && UUID_REGEX.test(id);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

/**
 * Shared server-side authorization guard for all /api/admin/* endpoints.
 * Enforces authentication, restaurant scoping, and role permissions on the server.
 */
export async function authorizeAdminRequest(
  restaurantId: string | null | undefined,
  allowedRoles: StaffRoleKey[]
) {
  if (!isSupabaseConfigured()) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Supabase is not configured in .env.local." },
        { status: 503 }
      ),
    };
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  const targetRestaurantId = restaurantId || ctx.primaryRestaurantId;
  if (!targetRestaurantId) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "No authorized restaurant found for this account." },
        { status: 403 }
      ),
    };
  }

  if (!hasRestaurantAccess(ctx, targetRestaurantId, allowedRoles)) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Forbidden: insufficient permissions for this restaurant." },
        { status: 403 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Database client unavailable." },
        { status: 503 }
      ),
    };
  }

  return {
    ok: true as const,
    ctx,
    supabase,
    restaurantId: targetRestaurantId,
  };
}

/**
 * Strictly restricts an API route to Platform Super Admin only.
 * Restaurant Admins, Managers, Kitchen Staff, and Customers all receive HTTP 403.
 */
export async function authorizeSuperAdminRequest() {
  if (!isSupabaseConfigured()) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Supabase is not configured in .env.local." },
        { status: 503 }
      ),
    };
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Authentication required." },
        { status: 401 }
      ),
    };
  }

  if (!ctx.isSuperAdmin) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Forbidden: Platform Super Admin access required." },
        { status: 403 }
      ),
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      ok: false as const,
      response: NextResponse.json(
        { error: "Database client unavailable." },
        { status: 503 }
      ),
    };
  }

  return { ok: true as const, ctx, supabase };
}

/**
 * Appends an administrative action to public.admin_audit_logs (best-effort).
 */
export async function logAdminAuditEvent(params: {
  supabase: NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;
  actorUserId: string;
  actorEmail: string;
  actorRole: string;
  restaurantId?: string | null;
  action: string;
  entityType: string;
  entityId?: string;
  summary: string;
  metadata?: Record<string, unknown>;
}) {
  try {
    await params.supabase.from("admin_audit_logs").insert({
      actor_user_id: params.actorUserId,
      actor_email: params.actorEmail,
      actor_role: params.actorRole,
      restaurant_id: params.restaurantId ?? null,
      action: params.action,
      entity_type: params.entityType,
      entity_id: params.entityId ?? "",
      summary: params.summary,
      metadata: params.metadata ?? {},
    });
  } catch {
    // Do not block the primary operation if the Phase 5 audit table isn't migrated yet
  }
}
