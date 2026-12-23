import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { resolveCurrentTenant } from "@/lib/tenant";
import {
  DEFAULT_RESERVATION_CONFIG,
  validateReservationInput,
  type ReservationConfig,
} from "@/lib/reservations";

/**
 * GET /api/reservations
 * Lists authenticated customer's own reservations.
 */
export async function GET() {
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

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  const { data, error } = await supabase
    .from("table_reservations")
    .select("*")
    .eq("customer_user_id", ctx.userId)
    .order("reservation_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ reservations: data ?? [] });
}

/**
 * POST /api/reservations
 * Creates a table reservation via atomic advisory-locked PostgreSQL RPC
 * `create_table_reservation`.
 */
export async function POST(request: Request) {
  const rl = checkRateLimit(`res_create:${getClientIp(request)}`, 10, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many reservation requests. Please wait a moment." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Online reservations require Supabase configuration." },
      { status: 503 }
    );
  }

  let body: {
    guestName?: unknown;
    guestPhone?: unknown;
    guestEmail?: unknown;
    reservationDate?: unknown;
    timeSlot?: unknown;
    partySize?: unknown;
    notes?: unknown;
  };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const tenant = await resolveCurrentTenant();
  if (!tenant.restaurant || tenant.isSuspended) {
    return NextResponse.json(
      { error: "This restaurant is not accepting reservations right now." },
      { status: 400 }
    );
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Database unavailable." }, { status: 503 });
  }

  let config: ReservationConfig = { ...DEFAULT_RESERVATION_CONFIG };
  const { data: settings } = await supabase
    .from("restaurant_settings")
    .select(
      "reservations_enabled, reservation_open_time, reservation_close_time, reservation_slot_minutes, reservation_max_guests_per_slot, reservation_max_party_size, reservation_advance_days"
    )
    .eq("restaurant_id", tenant.restaurant.id)
    .maybeSingle();

  if (settings) {
    config = {
      enabled: settings.reservations_enabled ?? true,
      openTime: settings.reservation_open_time || "12:00",
      closeTime: settings.reservation_close_time || "22:30",
      slotMinutes: settings.reservation_slot_minutes === 60 ? 60 : 30,
      maxGuestsPerSlot: Number(settings.reservation_max_guests_per_slot ?? 24),
      maxPartySize: Number(settings.reservation_max_party_size ?? 12),
      advanceDays: Number(settings.reservation_advance_days ?? 30),
    };
  }

  if (!config.enabled) {
    return NextResponse.json(
      { error: "Online table reservations are currently paused." },
      { status: 400 }
    );
  }

  const guestName = typeof body.guestName === "string" ? body.guestName : "";
  const guestPhone = typeof body.guestPhone === "string" ? body.guestPhone : "";
  const guestEmail = typeof body.guestEmail === "string" ? body.guestEmail : "";
  const reservationDate =
    typeof body.reservationDate === "string" ? body.reservationDate.trim() : "";
  const timeSlot = typeof body.timeSlot === "string" ? body.timeSlot.trim() : "";
  const partySize = Number(body.partySize);
  const notes = typeof body.notes === "string" ? body.notes : "";

  const check = validateReservationInput(
    {
      guestName,
      guestPhone,
      guestEmail,
      reservationDate,
      timeSlot,
      partySize,
      notes,
    },
    config
  );

  if (!check.valid) {
    return NextResponse.json(
      {
        error: "Please fix the highlighted fields.",
        fieldErrors: check.errors,
      },
      { status: 400 }
    );
  }

  const { data, error } = await supabase.rpc("create_table_reservation", {
    p_restaurant_id: tenant.restaurant.id,
    p_guest_name: guestName.trim(),
    p_guest_phone: check.normalizedPhone,
    p_guest_email: guestEmail.trim(),
    p_reservation_date: reservationDate,
    p_time_slot: timeSlot,
    p_party_size: partySize,
    p_notes: notes.trim(),
  });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row) {
    return NextResponse.json(
      { error: "Reservation could not be created." },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      reservationId: row.reservation_id,
      reservationRef: row.reservation_ref,
      status: row.status,
      reservationDate,
      timeSlot,
      partySize,
      guestName: guestName.trim(),
    },
    { status: 201 }
  );
}
