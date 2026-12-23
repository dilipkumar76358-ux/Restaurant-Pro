import { NextRequest, NextResponse } from "next/server";
import {
  authorizeAdminRequest,
  isValidUuid,
  logAdminAuditEvent,
} from "@/lib/admin-helpers";
import {
  isValidReservationStatusTransition,
  type ReservationStatus,
} from "@/lib/reservations";

const VALID_STATUSES = new Set<ReservationStatus>([
  "pending",
  "confirmed",
  "rejected",
  "cancelled",
  "completed",
  "seated",
]);

/**
 * PATCH /api/admin/reservations/[id]
 * Updates reservation status (confirm, reject, cancel, complete) or details
 * strictly within the authorized restaurant.
 */
export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid reservation ID." },
      { status: 400 }
    );
  }

  let body: {
    restaurantId?: string;
    status?: string;
    statusReason?: string;
    reservation_date?: string;
    time_slot?: string;
    party_size?: number;
    seating_preference?: string;
    notes?: string;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const auth = await authorizeAdminRequest(body.restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  const { data: existing, error: fetchError } = await auth.supabase
    .from("table_reservations")
    .select("*")
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .maybeSingle();

  if (fetchError) {
    return NextResponse.json({ error: fetchError.message }, { status: 400 });
  }

  if (!existing) {
    return NextResponse.json(
      { error: "Reservation not found for this restaurant." },
      { status: 404 }
    );
  }

  const updates: Record<string, unknown> = {};
  const nowIso = new Date().toISOString();

  if (body.status !== undefined) {
    const nextStatus = body.status as ReservationStatus;
    if (!VALID_STATUSES.has(nextStatus)) {
      return NextResponse.json(
        { error: "Invalid reservation status." },
        { status: 400 }
      );
    }
    if (
      !isValidReservationStatusTransition(
        existing.status as ReservationStatus,
        nextStatus,
        auth.ctx.effectiveRole
      )
    ) {
      return NextResponse.json(
        {
          error: `Transition from '${existing.status}' to '${nextStatus}' is not permitted.`,
        },
        { status: 403 }
      );
    }
    updates.status = nextStatus;
    if (nextStatus === "confirmed") updates.confirmed_at = nowIso;
    if (nextStatus === "rejected") updates.rejected_at = nowIso;
    if (nextStatus === "cancelled") updates.cancelled_at = nowIso;
    if (nextStatus === "completed") updates.completed_at = nowIso;
  }

  if (typeof body.statusReason === "string") {
    updates.status_reason = body.statusReason.trim().slice(0, 300);
  }
  if (
    typeof body.reservation_date === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(body.reservation_date)
  ) {
    updates.reservation_date = body.reservation_date;
  }
  if (
    typeof body.time_slot === "string" &&
    /^([01]\d|2[0-3]):[0-5]\d$/.test(body.time_slot)
  ) {
    updates.time_slot = body.time_slot;
  }
  if (body.party_size !== undefined) {
    const ps = Number(body.party_size);
    if (!Number.isInteger(ps) || ps < 1 || ps > 30) {
      return NextResponse.json(
        { error: "Party size must be between 1 and 30." },
        { status: 400 }
      );
    }
    updates.party_size = ps;
  }
  if (typeof body.seating_preference === "string") {
    updates.seating_preference = body.seating_preference.trim().slice(0, 100);
  }
  if (typeof body.notes === "string") {
    updates.notes = body.notes.trim().slice(0, 300);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No valid fields supplied to update." },
      { status: 400 }
    );
  }

  const { data: updated, error: updateError } = await auth.supabase
    .from("table_reservations")
    .update(updates)
    .eq("id", id)
    .eq("restaurant_id", auth.restaurantId)
    .select("*")
    .single();

  if (updateError || !updated) {
    return NextResponse.json(
      { error: updateError?.message ?? "Failed to update reservation." },
      { status: 400 }
    );
  }

  await logAdminAuditEvent({
    supabase: auth.supabase,
    actorUserId: auth.ctx.userId,
    actorEmail: auth.ctx.email,
    actorRole: auth.ctx.effectiveRole,
    restaurantId: auth.restaurantId,
    action: "reservation_updated",
    entityType: "table_reservation",
    entityId: id,
    summary: `Updated reservation ${existing.reservation_ref ?? id} (${existing.status} -> ${updated.status})`,
    metadata: {
      fromStatus: existing.status,
      toStatus: updated.status,
    },
  });

  return NextResponse.json({ reservation: updated });
}
