import { NextResponse } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { resolveCurrentTenant } from "@/lib/tenant";
import {
  DEFAULT_RESERVATION_CONFIG,
  addDaysToDateStr,
  formatTimeSlotLabel,
  generateTimeSlots,
  getKolkataNow,
  isSlotInPastKolkata,
  type ReservationConfig,
} from "@/lib/reservations";

/**
 * GET /api/reservations/availability?date=YYYY-MM-DD
 * Returns all time slots for the given date in Asia/Kolkata along with
 * booked/remaining capacity (no customer PII exposed).
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const { dateStr: todayIst } = getKolkataNow();
  const requestedDate = (searchParams.get("date") ?? todayIst).trim();

  if (!/^\d{4}-\d{2}-\d{2}$/.test(requestedDate)) {
    return NextResponse.json(
      { error: "Invalid date format. Use YYYY-MM-DD." },
      { status: 400 }
    );
  }

  let config: ReservationConfig = { ...DEFAULT_RESERVATION_CONFIG };
  const bookedBySlot = new Map<string, number>();

  if (isSupabaseConfigured()) {
    const tenant = await resolveCurrentTenant();
    if (!tenant.restaurant || tenant.isSuspended) {
      return NextResponse.json(
        { error: "Reservations are unavailable for this restaurant." },
        { status: 404 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (supabase) {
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
          slotMinutes:
            settings.reservation_slot_minutes === 60 ? 60 : 30,
          maxGuestsPerSlot: Number(settings.reservation_max_guests_per_slot ?? 24),
          maxPartySize: Number(settings.reservation_max_party_size ?? 12),
          advanceDays: Number(settings.reservation_advance_days ?? 30),
        };
      }

      const { data: availRows } = await supabase.rpc(
        "get_reservation_slot_availability",
        {
          p_restaurant_id: tenant.restaurant.id,
          p_date: requestedDate,
        }
      );

      for (const row of (availRows ?? []) as Array<{
        time_slot: string;
        booked_guests: number;
      }>) {
        bookedBySlot.set(row.time_slot, Number(row.booked_guests ?? 0));
      }
    }
  }

  const maxDate = addDaysToDateStr(todayIst, config.advanceDays);
  const isDateOutOfRange = requestedDate < todayIst || requestedDate > maxDate;

  const rawSlots = generateTimeSlots(
    config.openTime,
    config.closeTime,
    config.slotMinutes
  );

  const slots = rawSlots.map((slot) => {
    const bookedGuests = bookedBySlot.get(slot) ?? 0;
    const remainingGuests = Math.max(0, config.maxGuestsPerSlot - bookedGuests);
    const isPast =
      isDateOutOfRange || isSlotInPastKolkata(requestedDate, slot);

    return {
      timeSlot: slot,
      label: formatTimeSlotLabel(slot),
      bookedGuests,
      remainingGuests,
      maxGuests: config.maxGuestsPerSlot,
      isPast,
      isFull: remainingGuests <= 0,
    };
  });

  return NextResponse.json({
    date: requestedDate,
    todayIst,
    maxDate,
    config,
    slots,
  });
}
