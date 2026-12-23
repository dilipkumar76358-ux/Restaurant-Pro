import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { isValidUuid } from "@/lib/admin-helpers";
import {
  isValidReservationStatusTransition,
  type ReservationStatus,
} from "@/lib/reservations";

/**
 * PATCH /api/reservations/[id]
 * Allows an authenticated customer to cancel their own pending/confirmed reservation.
 */
export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json(
      { error: "Invalid reservation ID." },
      { status: 400 }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 }
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    return NextResponse.json(
      { error: "Authentication required." },
      { status: 401 }
    );
  }

  let body: { status?: unknown };
  try {
    body = (await request.json()) as { status?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (body.status !== "cancelled") {
    return NextResponse.json(
      { error: "Customers can only cancel their own reservations." },
      { status: 403 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data: existing } = await supabase
    .from("table_reservations")
    .select("id, status, customer_user_id")
    .eq("id", id)
    .eq("customer_user_id", ctx.userId)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json(
      { error: "Reservation not found for your account." },
      { status: 404 }
    );
  }

  if (
    !isValidReservationStatusTransition(
      existing.status as ReservationStatus,
      "cancelled",
      "customer"
    )
  ) {
    return NextResponse.json(
      { error: `Cannot cancel a reservation in '${existing.status}' state.` },
      { status: 400 }
    );
  }

  const { data: updated, error } = await supabase
    .from("table_reservations")
    .update({
      status: "cancelled",
      cancelled_at: new Date().toISOString(),
      status_reason: "Cancelled by guest",
    })
    .eq("id", id)
    .eq("customer_user_id", ctx.userId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ reservation: updated });
}
