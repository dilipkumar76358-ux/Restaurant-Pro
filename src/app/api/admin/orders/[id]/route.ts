import { NextRequest, NextResponse } from "next/server";
import {
  authorizeAdminRequest,
  logAdminAuditEvent,
} from "@/lib/admin-helpers";
import {
  isValidOrderStatusTransition,
  type OrderStatus,
} from "@/lib/order-status";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALID_TARGET_STATUSES = new Set<OrderStatus>([
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
]);

/**
 * PATCH /api/admin/orders/[id]
 * Advances or cancels an order strictly within the authorized restaurant and role bounds.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!UUID_RE.test(id)) {
    return NextResponse.json({ error: "Invalid order ID." }, { status: 400 });
  }

  let body: {
    restaurantId?: string;
    status?: string;
    statusReason?: string;
  };

  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const auth = await authorizeAdminRequest(body.restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
    "kitchen_staff",
  ]);
  if (!auth.ok) return auth.response;

  const nextStatus = body.status as OrderStatus | undefined;
  if (!nextStatus || !VALID_TARGET_STATUSES.has(nextStatus)) {
    return NextResponse.json(
      { error: "Invalid target order status." },
      { status: 400 }
    );
  }

  const { data: existing, error: fetchError } = await auth.supabase
    .from("orders")
    .select("id, order_ref, status, restaurant_id")
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 400 });
  }

  if (!existing) {
    return NextResponse.json(
      { error: "Order not found for this restaurant." },
      { status: 404 }
    );
  }

  const currentStatus = existing.status as OrderStatus;
  if (
    !isValidOrderStatusTransition(
      currentStatus,
      nextStatus,
      auth.ctx.effectiveRole
    )
  ) {
    return NextResponse.json(
      {
        error: `Transition from '${currentStatus}' to '${nextStatus}' is not permitted for role '${auth.ctx.effectiveRole}'.`,
      },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();
  const updates: Record<string, unknown> = {
    status: nextStatus,
  };

  if (nextStatus === "confirmed") updates.accepted_at = nowIso;
  if (nextStatus === "completed") updates.completed_at = nowIso;
  if (nextStatus === "cancelled") updates.cancelled_at = nowIso;
  if (typeof body.statusReason === "string" && body.statusReason.trim()) {
    updates.status_reason = body.statusReason.trim().slice(0, 300);
  }

  const { data: updated, error: updateError } = await auth.supabase
    .from("orders")
    .update(updates)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("*, order_items(*)")
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      { error: updateError?.message ?? "Failed to update order status." },
      { status: 400 }
    );
  }

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: auth.restaurantId,
    action: "order_status_updated",
    entityType: "order",
    entityId: id,
    summary: `Updated order ${existing.order_ref} from ${currentStatus} to ${nextStatus}`,
    metadata: {
      fromStatus: currentStatus,
      toStatus: nextStatus,
    },
  });

  return NextResponse.json({ order: updated });
}
