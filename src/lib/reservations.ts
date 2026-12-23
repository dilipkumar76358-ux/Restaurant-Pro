import { normalizeIndianMobile } from "@/lib/cart";
import type { AppRole } from "@/types/database";

export const ASIA_KOLKATA_TZ = "Asia/Kolkata";

export type ReservationStatus =
  | "pending"
  | "confirmed"
  | "rejected"
  | "cancelled"
  | "completed"
  | "seated";

export const RESERVATION_STATUS_LABELS: Record<ReservationStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  completed: "Completed",
  seated: "Seated",
};

export interface ReservationConfig {
  enabled: boolean;
  openTime: string;
  closeTime: string;
  slotMinutes: 30 | 60;
  maxGuestsPerSlot: number;
  maxPartySize: number;
  advanceDays: number;
}

export const DEFAULT_RESERVATION_CONFIG: ReservationConfig = {
  enabled: true,
  openTime: "12:00",
  closeTime: "22:30",
  slotMinutes: 30,
  maxGuestsPerSlot: 24,
  maxPartySize: 12,
  advanceDays: 30,
};

export function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function formatTimeSlotLabel(hhmm: string): string {
  const mins = parseTimeToMinutes(hhmm);
  if (mins === null) return hhmm;
  const h24 = Math.floor(mins / 60);
  const m = mins % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, "0")} ${period}`;
}

export function generateTimeSlots(
  openTime: string,
  closeTime: string,
  slotMinutes: number = 30
): string[] {
  const start = parseTimeToMinutes(openTime) ?? 12 * 60;
  const end = parseTimeToMinutes(closeTime) ?? 22 * 60 + 30;
  const step = slotMinutes === 60 ? 60 : 30;

  if (end <= start) return [];
  const slots: string[] = [];
  for (let t = start; t < end; t += step) {
    slots.push(formatMinutesToHHMM(t));
  }
  return slots;
}

export function getKolkataNow(nowDate: Date = new Date()): {
  dateStr: string;
  minutesFromMidnight: number;
} {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: ASIA_KOLKATA_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(nowDate);

  const byType = new Map<string, string>();
  for (const part of parts) {
    byType.set(part.type, part.value);
  }

  const year = byType.get("year") ?? "2026";
  const month = byType.get("month") ?? "01";
  const day = byType.get("day") ?? "01";
  const rawHour = Number(byType.get("hour") ?? "0");
  const hour = rawHour === 24 ? 0 : rawHour;
  const minute = Number(byType.get("minute") ?? "0");

  return {
    dateStr: `${year}-${month}-${day}`,
    minutesFromMidnight: hour * 60 + minute,
  };
}

export function addDaysToDateStr(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function isSlotInPastKolkata(
  dateStr: string,
  hhmm: string,
  nowDate: Date = new Date()
): boolean {
  const { dateStr: todayIst, minutesFromMidnight } = getKolkataNow(nowDate);
  if (dateStr < todayIst) return true;
  if (dateStr > todayIst) return false;
  const slotMinutes = parseTimeToMinutes(hhmm);
  if (slotMinutes === null) return true;
  return slotMinutes <= minutesFromMidnight;
}

export interface ReservationInput {
  guestName: string;
  guestPhone: string;
  guestEmail?: string;
  reservationDate: string;
  timeSlot: string;
  partySize: number;
  notes?: string;
}

export type ReservationFieldErrors = Partial<
  Record<keyof ReservationInput, string>
>;

export function validateReservationInput(
  input: ReservationInput,
  config: ReservationConfig = DEFAULT_RESERVATION_CONFIG,
  nowDate: Date = new Date()
):
  | { valid: true; normalizedPhone: string }
  | { valid: false; errors: ReservationFieldErrors } {
  const errors: ReservationFieldErrors = {};

  if (input.guestName.trim().length < 2) {
    errors.guestName = "Please enter your full name (at least 2 characters).";
  }

  const normalizedPhone = normalizeIndianMobile(input.guestPhone);
  if (!/^[6-9]\d{9}$/.test(normalizedPhone)) {
    errors.guestPhone = "Enter a valid 10-digit Indian mobile number.";
  }

  const cleanEmail = (input.guestEmail ?? "").trim();
  if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    errors.guestEmail = "Please enter a valid email address or leave it blank.";
  }

  const { dateStr: todayIst } = getKolkataNow(nowDate);
  const maxDate = addDaysToDateStr(todayIst, config.advanceDays);

  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.reservationDate)) {
    errors.reservationDate = "Please select a valid reservation date.";
  } else if (input.reservationDate < todayIst) {
    errors.reservationDate = "Past dates cannot be booked.";
  } else if (input.reservationDate > maxDate) {
    errors.reservationDate = `Bookings are open up to ${config.advanceDays} days in advance.`;
  }

  const allowedSlots = generateTimeSlots(
    config.openTime,
    config.closeTime,
    config.slotMinutes
  );

  if (!input.timeSlot || !allowedSlots.includes(input.timeSlot)) {
    errors.timeSlot = "Please choose a valid time slot within opening hours.";
  } else if (
    !errors.reservationDate &&
    isSlotInPastKolkata(input.reservationDate, input.timeSlot, nowDate)
  ) {
    errors.timeSlot = "This time slot has already passed in IST (Asia/Kolkata).";
  }

  if (
    !Number.isInteger(input.partySize) ||
    input.partySize < 1 ||
    input.partySize > config.maxPartySize
  ) {
    errors.partySize = `Party size must be between 1 and ${config.maxPartySize} guests.`;
  }

  if ((input.notes ?? "").trim().length > 300) {
    errors.notes = "Special requests must be 300 characters or fewer.";
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return { valid: true, normalizedPhone };
}

const ADMIN_ALLOWED_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  pending: ["confirmed", "rejected", "cancelled"],
  confirmed: ["completed", "cancelled"],
  seated: ["completed", "cancelled"],
  rejected: [],
  cancelled: [],
  completed: [],
};

export function getAllowedNextReservationStatuses(
  current: ReservationStatus,
  role: AppRole
): ReservationStatus[] {
  if (
    role === "platform_super_admin" ||
    role === "restaurant_admin" ||
    role === "restaurant_manager"
  ) {
    return ADMIN_ALLOWED_TRANSITIONS[current] ?? [];
  }
  if (role === "customer" && (current === "pending" || current === "confirmed")) {
    return ["cancelled"];
  }
  return [];
}

export function isValidReservationStatusTransition(
  current: ReservationStatus,
  next: ReservationStatus,
  role: AppRole
): boolean {
  return getAllowedNextReservationStatuses(current, role).includes(next);
}
