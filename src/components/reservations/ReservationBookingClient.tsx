"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  AlertCircle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Phone,
  Users,
} from "lucide-react";
import type { TableReservationRecord } from "@/types/database";
import {
  RESERVATION_STATUS_LABELS,
  formatTimeSlotLabel,
  type ReservationConfig,
  type ReservationFieldErrors,
  type ReservationStatus,
} from "@/lib/reservations";
import { cn } from "@/lib/utils";

interface SlotOption {
  timeSlot: string;
  label: string;
  bookedGuests: number;
  remainingGuests: number;
  maxGuests: number;
  isPast: boolean;
  isFull: boolean;
}

interface ReservationConfirmation {
  reservationId: string;
  reservationRef: string;
  status: ReservationStatus;
  reservationDate: string;
  timeSlot: string;
  partySize: number;
  guestName: string;
}

const STATUS_BADGE: Record<ReservationStatus, string> = {
  pending: "border-amber-300 bg-amber-50 text-amber-900",
  confirmed: "border-emerald-300 bg-emerald-50 text-emerald-900",
  rejected: "border-rose-300 bg-rose-50 text-rose-900",
  cancelled: "border-slate-300 bg-slate-100 text-slate-800",
  completed: "border-sky-300 bg-sky-50 text-sky-900",
  seated: "border-indigo-300 bg-indigo-50 text-indigo-900",
};

interface ReservationBookingClientProps {
  supabaseLive: boolean;
  isSignedIn: boolean;
  initialDate: string;
  initialMaxDate: string;
  initialConfig: ReservationConfig;
  initialSlots: SlotOption[];
  prefillName?: string;
  prefillPhone?: string;
  prefillEmail?: string;
  restaurantPhone: string;
  addressLines: string[];
  hours: Array<{ days: string; hours: string }>;
  initialMyReservations: TableReservationRecord[];
}

export function ReservationBookingClient({
  supabaseLive,
  isSignedIn,
  initialDate,
  initialMaxDate,
  initialConfig,
  initialSlots,
  prefillName = "",
  prefillPhone = "",
  prefillEmail = "",
  restaurantPhone,
  addressLines,
  hours,
  initialMyReservations,
}: ReservationBookingClientProps) {
  const [guestName, setGuestName] = useState(prefillName);
  const [guestPhone, setGuestPhone] = useState(prefillPhone);
  const [guestEmail, setGuestEmail] = useState(prefillEmail);
  const [reservationDate, setReservationDate] = useState(initialDate);
  const [timeSlot, setTimeSlot] = useState("");
  const [partySize, setPartySize] = useState(2);
  const [notes, setNotes] = useState("");

  const [config, setConfig] = useState<ReservationConfig>(initialConfig);
  const [slots, setSlots] = useState<SlotOption[]>(initialSlots);
  const [slotsLoading, setSlotsLoading] = useState(false);

  const [fieldErrors, setFieldErrors] = useState<ReservationFieldErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmation, setConfirmation] =
    useState<ReservationConfirmation | null>(null);

  const [myReservations, setMyReservations] = useState<TableReservationRecord[]>(
    initialMyReservations
  );
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const fetchAvailability = useCallback(async (dateValue: string) => {
    setSlotsLoading(true);
    try {
      const res = await fetch(
        `/api/reservations/availability?date=${encodeURIComponent(dateValue)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = (await res.json()) as {
        config?: ReservationConfig;
        slots?: SlotOption[];
      };
      if (data.config) setConfig(data.config);
      if (data.slots) {
        setSlots(data.slots);
        setTimeSlot((prev) => {
          const stillOpen = data.slots!.find(
            (s) => s.timeSlot === prev && !s.isPast && !s.isFull
          );
          return stillOpen ? prev : "";
        });
      }
    } catch {
      // Ignore transient refresh failure
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (reservationDate !== initialDate) {
      void fetchAvailability(reservationDate);
    }
  }, [reservationDate, initialDate, fetchAvailability]);

  const refreshMyReservations = async () => {
    if (!isSignedIn) return;
    try {
      const res = await fetch("/api/reservations", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        reservations?: TableReservationRecord[];
      };
      if (data.reservations) setMyReservations(data.reservations);
    } catch {
      // Ignore
    }
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFieldErrors({});
    setServerError(null);

    if (!timeSlot) {
      setFieldErrors({ timeSlot: "Please select an available time slot." });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          guestName,
          guestPhone,
          guestEmail,
          reservationDate,
          timeSlot,
          partySize,
          notes,
        }),
      });

      const data = (await res.json()) as ReservationConfirmation & {
        error?: string;
        fieldErrors?: ReservationFieldErrors;
      };

      if (!res.ok || !data.reservationRef) {
        if (data.fieldErrors) setFieldErrors(data.fieldErrors);
        setServerError(
          data.error ?? "Unable to submit reservation. Please check your details."
        );
        void fetchAvailability(reservationDate);
        return;
      }

      setConfirmation(data);
      setNotes("");
      void fetchAvailability(reservationDate);
      void refreshMyReservations();
    } catch {
      setServerError("Network error while submitting reservation. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancelReservation = async (id: string) => {
    if (!window.confirm("Cancel this table reservation?")) return;
    setCancellingId(id);
    try {
      const res = await fetch(`/api/reservations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "cancelled" }),
      });
      if (res.ok) {
        await refreshMyReservations();
        void fetchAvailability(reservationDate);
      }
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="space-y-12">
      {confirmation && (
        <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-6 shadow-sm sm:p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-1 h-6 w-6 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-800">
                  Reservation Submitted
                </p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-emerald-950">
                  Reference: {confirmation.reservationRef}
                </h2>
                <p className="mt-1 text-sm text-emerald-900">
                  {confirmation.guestName} ·{" "}
                  <strong>{confirmation.partySize}</strong>{" "}
                  {confirmation.partySize === 1 ? "Guest" : "Guests"} on{" "}
                  <strong>{confirmation.reservationDate}</strong> at{" "}
                  <strong>{formatTimeSlotLabel(confirmation.timeSlot)} IST</strong>
                </p>
              </div>
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-[0.12em]",
                STATUS_BADGE[confirmation.status]
              )}
            >
              {RESERVATION_STATUS_LABELS[confirmation.status]}
            </span>
          </div>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => setConfirmation(null)}
              className="rounded-full bg-maroon-900 px-5 py-2 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
            >
              Book Another Table
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
        {/* Left: Booking Form */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-8 lg:col-span-7"
        >
          <div className="border-b border-cream-200 pb-4">
            <h2 className="font-serif text-3xl font-semibold text-maroon-900">
              Reserve Your Table
            </h2>
            <p className="mt-1 text-xs text-ink-muted">
              All times are in Indian Standard Time (Asia/Kolkata).{" "}
              {!config.enabled && "Online reservations are currently paused."}
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-maroon-600/40 bg-maroon-100 px-4 py-3 text-sm text-maroon-900"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700"
                aria-hidden="true"
              />
              <p>{serverError}</p>
            </div>
          )}

          {/* Date & Party Size */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="res-date"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
              >
                <CalendarDays className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                Reservation Date <span className="text-maroon-600">*</span>
              </label>
              <input
                id="res-date"
                type="date"
                min={initialDate}
                max={initialMaxDate}
                value={reservationDate}
                onChange={(e) => setReservationDate(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
              />
              {fieldErrors.reservationDate && (
                <p className="mt-1 text-xs font-medium text-maroon-700">
                  {fieldErrors.reservationDate}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-guests"
                className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
              >
                <Users className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                Number of Guests <span className="text-maroon-600">*</span>
              </label>
              <select
                id="res-guests"
                value={partySize}
                onChange={(e) => setPartySize(Number(e.target.value))}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
              >
                {Array.from(
                  { length: config.maxPartySize },
                  (_, idx) => idx + 1
                ).map((count) => (
                  <option key={count} value={count}>
                    {count} {count === 1 ? "Guest" : "Guests"}
                  </option>
                ))}
              </select>
              {fieldErrors.partySize && (
                <p className="mt-1 text-xs font-medium text-maroon-700">
                  {fieldErrors.partySize}
                </p>
              )}
            </div>
          </div>

          {/* Time Slot Grid */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
                <Clock className="h-3.5 w-3.5 text-gold-600" aria-hidden="true" />
                Preferred Time (IST) <span className="text-maroon-600">*</span>
              </span>
              {slotsLoading && (
                <span className="text-[11px] text-ink-muted">Refreshing...</span>
              )}
            </div>

            {slots.length === 0 ? (
              <p className="rounded-lg border border-cream-300 bg-cream-100 p-3 text-xs text-ink-muted">
                No time slots configured for this date.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
                {slots.map((slot) => {
                  const unavailableForParty =
                    slot.isPast ||
                    slot.isFull ||
                    slot.remainingGuests < partySize;
                  const selected = timeSlot === slot.timeSlot;
                  return (
                    <button
                      key={slot.timeSlot}
                      type="button"
                      disabled={unavailableForParty || !config.enabled}
                      onClick={() => {
                        setTimeSlot(slot.timeSlot);
                        if (fieldErrors.timeSlot) {
                          setFieldErrors((p) => ({ ...p, timeSlot: undefined }));
                        }
                      }}
                      className={cn(
                        "rounded-xl border px-2.5 py-2 text-center transition-all disabled:cursor-not-allowed disabled:opacity-45",
                        selected
                          ? "border-maroon-900 bg-maroon-900 text-cream-50 shadow-sm"
                          : "border-cream-300 bg-cream-100/70 text-maroon-900 hover:border-gold-400"
                      )}
                    >
                      <span className="block text-xs font-semibold">
                        {slot.label}
                      </span>
                      <span
                        className={cn(
                          "mt-0.5 block text-[10px]",
                          selected ? "text-gold-200" : "text-ink-muted"
                        )}
                      >
                        {slot.isPast
                          ? "Past"
                          : slot.isFull || slot.remainingGuests < partySize
                            ? "Full"
                            : `${slot.remainingGuests} left`}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
            {fieldErrors.timeSlot && (
              <p className="mt-1.5 text-xs font-medium text-maroon-700">
                {fieldErrors.timeSlot}
              </p>
            )}
          </div>

          {/* Guest Details */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="res-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
              >
                Full Name <span className="text-maroon-600">*</span>
              </label>
              <input
                id="res-name"
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="e.g. Ananya Reddy"
                className="w-full rounded-lg border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
              />
              {fieldErrors.guestName && (
                <p className="mt-1 text-xs font-medium text-maroon-700">
                  {fieldErrors.guestName}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="res-phone"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
              >
                Mobile Number <span className="text-maroon-600">*</span>
              </label>
              <input
                id="res-phone"
                type="tel"
                value={guestPhone}
                onChange={(e) => setGuestPhone(e.target.value)}
                placeholder="10-digit Indian mobile"
                className="w-full rounded-lg border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
              />
              {fieldErrors.guestPhone && (
                <p className="mt-1 text-xs font-medium text-maroon-700">
                  {fieldErrors.guestPhone}
                </p>
              )}
            </div>
          </div>

          <div>
            <label
              htmlFor="res-email"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Email Address{" "}
              <span className="font-normal normal-case tracking-normal text-ink-muted">
                (Optional)
              </span>
            </label>
            <input
              id="res-email"
              type="email"
              value={guestEmail}
              onChange={(e) => setGuestEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
            />
            {fieldErrors.guestEmail && (
              <p className="mt-1 text-xs font-medium text-maroon-700">
                {fieldErrors.guestEmail}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="res-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Special Requests{" "}
              <span className="font-normal normal-case tracking-normal text-ink-muted">
                (Optional)
              </span>
            </label>
            <textarea
              id="res-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Family seating, high chair, anniversary note, etc."
              className="w-full rounded-lg border border-cream-300 bg-cream-100/70 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
            />
            {fieldErrors.notes && (
              <p className="mt-1 text-xs font-medium text-maroon-700">
                {fieldErrors.notes}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !supabaseLive || !config.enabled}
            className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-maroon-900 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 shadow-sm transition-colors hover:bg-maroon-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Submitting Reservation...
              </>
            ) : (
              "Submit Reservation"
            )}
          </button>
        </form>

        {/* Right: Info + My Reservations */}
        <aside className="space-y-6 lg:col-span-5">
          <div className="rounded-2xl border border-gold-400/40 bg-maroon-900 p-7 text-cream-50 shadow-md">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-gold-300">
              Dining Details
            </p>
            <h3 className="mt-2 font-serif text-3xl font-semibold">
              Pista House Kurnool
            </h3>

            <div className="mt-5 space-y-4 text-sm text-cream-200/90">
              <div className="flex items-start gap-3">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                <div>
                  {addressLines.map((line) => (
                    <span key={line} className="block">
                      {line}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" aria-hidden="true" />
                <span>{restaurantPhone}</span>
              </div>
              <div className="border-t border-gold-400/20 pt-4 text-xs">
                {hours.map((row) => (
                  <p key={row.days} className="mt-1">
                    <strong className="text-cream-50">{row.days}:</strong>{" "}
                    {row.hours}
                  </p>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6">
            <div className="flex items-center justify-between gap-2 border-b border-cream-200 pb-3">
              <h3 className="font-serif text-2xl font-semibold text-maroon-900">
                My Reservations
              </h3>
              {!isSignedIn && supabaseLive && (
                <Link
                  href="/login?next=/reservations"
                  className="text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 underline hover:text-gold-600"
                >
                  Sign In
                </Link>
              )}
            </div>

            {!isSignedIn ? (
              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                Sign in to view your reservation history and cancel upcoming
                bookings online. Guest bookings without signing in receive a
                confirmation reference immediately upon submission.
              </p>
            ) : myReservations.length === 0 ? (
              <p className="mt-4 text-xs text-ink-muted">
                No reservations found for your account yet.
              </p>
            ) : (
              <ul className="mt-4 space-y-3">
                {myReservations.map((resItem) => {
                  const canCancel =
                    resItem.status === "pending" ||
                    resItem.status === "confirmed";
                  return (
                    <li
                      key={resItem.id}
                      className="rounded-xl border border-cream-300 bg-cream-100/70 p-3.5 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-semibold text-maroon-900">
                          {resItem.reservation_ref ?? resItem.id.slice(0, 8)}
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em]",
                            STATUS_BADGE[resItem.status]
                          )}
                        >
                          {RESERVATION_STATUS_LABELS[resItem.status]}
                        </span>
                      </div>
                      <p className="mt-1.5 text-ink">
                        {resItem.reservation_date} ·{" "}
                        {formatTimeSlotLabel(resItem.time_slot)} ·{" "}
                        {resItem.party_size}{" "}
                        {resItem.party_size === 1 ? "Guest" : "Guests"}
                      </p>
                      {resItem.status_reason && (
                        <p className="mt-1 text-[11px] text-ink-muted">
                          Note: {resItem.status_reason}
                        </p>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          disabled={cancellingId === resItem.id}
                          onClick={() => void handleCancelReservation(resItem.id)}
                          className="mt-2 font-semibold text-rose-800 underline hover:text-rose-950 disabled:opacity-50"
                        >
                          {cancellingId === resItem.id
                            ? "Cancelling..."
                            : "Cancel Reservation"}
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
