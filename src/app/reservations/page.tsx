import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { ReservationBookingClient } from "@/components/reservations/ReservationBookingClient";
import { getStorefrontInfo } from "@/lib/storefront";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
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
import type { TableReservationRecord } from "@/types/database";

export const metadata: Metadata = {
  title: "Book a Table",
  description:
    "Reserve a dining table online at Pista House Kurnool with real-time slot availability.",
};

export const dynamic = "force-dynamic";

export default async function ReservationsPage() {
  const supabaseLive = isSupabaseConfigured();
  const [info, ctx] = await Promise.all([
    getStorefrontInfo(),
    supabaseLive ? getAuthorizedUserContext() : Promise.resolve(null),
  ]);

  const { dateStr: todayIst } = getKolkataNow();
  let config: ReservationConfig = { ...DEFAULT_RESERVATION_CONFIG };
  const bookedBySlot = new Map<string, number>();
  let prefillName = "";
  let prefillPhone = "";
  const prefillEmail = ctx?.email ?? "";
  let initialMyReservations: TableReservationRecord[] = [];

  if (supabaseLive) {
    const [tenant, supabase] = await Promise.all([
      resolveCurrentTenant(),
      createSupabaseServerClient(),
    ]);

    if (supabase && tenant.restaurant && !tenant.isSuspended) {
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

      const { data: availRows } = await supabase.rpc(
        "get_reservation_slot_availability",
        {
          p_restaurant_id: tenant.restaurant.id,
          p_date: todayIst,
        }
      );

      for (const row of (availRows ?? []) as Array<{
        time_slot: string;
        booked_guests: number;
      }>) {
        bookedBySlot.set(row.time_slot, Number(row.booked_guests ?? 0));
      }

      if (ctx) {
        const [profileRes, myRes] = await Promise.all([
          supabase
            .from("profiles")
            .select("full_name, phone")
            .eq("id", ctx.userId)
            .maybeSingle(),
          supabase
            .from("table_reservations")
            .select("*")
            .eq("customer_user_id", ctx.userId)
            .order("reservation_date", { ascending: false })
            .order("created_at", { ascending: false })
            .limit(20),
        ]);

        prefillName = profileRes.data?.full_name ?? "";
        prefillPhone = profileRes.data?.phone ?? "";
        initialMyReservations = (myRes.data ?? []) as TableReservationRecord[];
      }
    }
  }

  const maxDate = addDaysToDateStr(todayIst, config.advanceDays);
  const initialSlots = generateTimeSlots(
    config.openTime,
    config.closeTime,
    config.slotMinutes
  ).map((slot) => {
    const bookedGuests = bookedBySlot.get(slot) ?? 0;
    const remainingGuests = Math.max(0, config.maxGuestsPerSlot - bookedGuests);
    return {
      timeSlot: slot,
      label: formatTimeSlotLabel(slot),
      bookedGuests,
      remainingGuests,
      maxGuests: config.maxGuestsPerSlot,
      isPast: isSlotInPastKolkata(todayIst, slot),
      isFull: remainingGuests <= 0,
    };
  });

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Table Reservations"
            title="Book a Table"
            tone="dark"
            description="Select your preferred date, IST time slot, and party size to reserve your table."
          />
        </Container>
      </section>

      <Container className="pt-10">
        {!supabaseLive && (
          <PlaceholderBanner
            badge="Configuration Required"
            title="Supabase Credentials Not Configured Yet"
            description="Configure Supabase in .env.local and run 0009_table_reservations.sql to enable live table bookings."
          />
        )}

        <div className="mt-6">
          <ReservationBookingClient
            supabaseLive={supabaseLive}
            isSignedIn={Boolean(ctx)}
            initialDate={todayIst}
            initialMaxDate={maxDate}
            initialConfig={config}
            initialSlots={initialSlots}
            prefillName={prefillName}
            prefillPhone={prefillPhone}
            prefillEmail={prefillEmail}
            restaurantPhone={info.settings.phone}
            addressLines={info.settings.addressLines}
            hours={info.settings.hours}
            initialMyReservations={initialMyReservations}
          />
        </div>
      </Container>
    </div>
  );
}
