"use client";

import { useState } from "react";
import { AlertCircle, RefreshCw, Search } from "lucide-react";
import type { AppRole, TableReservationRecord } from "@/types/database";
import {
  RESERVATION_STATUS_LABELS,
  formatTimeSlotLabel,
  getAllowedNextReservationStatuses,
  type ReservationStatus,
} from "@/lib/reservations";
import { cn } from "@/lib/utils";

interface AdminReservationsManagerProps {
  restaurantId: string;
  role: AppRole;
  initialReservations: TableReservationRecord[];
}

const STATUS_BADGE: Record<ReservationStatus, string> = {
  pending: "border-amber-300 bg-amber-50 text-amber-900",
  confirmed: "border-emerald-300 bg-emerald-50 text-emerald-900",
  rejected: "border-rose-300 bg-rose-50 text-rose-900",
  cancelled: "border-slate-300 bg-slate-100 text-slate-800",
  completed: "border-sky-300 bg-sky-50 text-sky-900",
  seated: "border-indigo-300 bg-indigo-50 text-indigo-900",
};

const FILTER_TABS: Array<{ id: "all" | ReservationStatus; label: string }> = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "confirmed", label: "Confirmed" },
  { id: "rejected", label: "Rejected" },
  { id: "cancelled", label: "Cancelled" },
  { id: "completed", label: "Completed" },
];

export function AdminReservationsManager({
  restaurantId,
  role,
  initialReservations,
}: AdminReservationsManagerProps) {
  const [reservations, setReservations] =
    useState<TableReservationRecord[]>(initialReservations);
  const [statusFilter, setStatusFilter] = useState<"all" | ReservationStatus>(
    "all"
  );
  const [dateFilter, setDateFilter] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDate, setEditDate] = useState("");
  const [editSlot, setEditSlot] = useState("");
  const [editPartySize, setEditPartySize] = useState(2);
  const [editSeating, setEditSeating] = useState("");
  const [editNotes, setEditNotes] = useState("");

  const refreshReservations = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/admin/reservations?restaurantId=${encodeURIComponent(restaurantId)}`,
        { cache: "no-store" }
      );
      const data = (await res.json()) as {
        reservations?: TableReservationRecord[];
        error?: string;
      };
      if (!res.ok) {
        setError(data.error ?? "Failed to load reservations.");
        return;
      }
      if (data.reservations) setReservations(data.reservations);
    } catch {
      setError("Network error while refreshing reservations.");
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (
    id: string,
    nextStatus: ReservationStatus
  ) => {
    let statusReason: string | undefined;
    if (nextStatus === "rejected" || nextStatus === "cancelled") {
      const promptValue = window.prompt(
        `Optional reason for ${nextStatus} status:`,
        ""
      );
      if (promptValue === null) return;
      statusReason = promptValue.trim() || undefined;
    }

    setUpdatingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reservations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          status: nextStatus,
          statusReason,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Failed to update reservation status.");
        return;
      }
      await refreshReservations();
    } catch {
      setError("Network error while updating reservation.");
    } finally {
      setUpdatingId(null);
    }
  };

  const startEdit = (item: TableReservationRecord) => {
    setEditingId(item.id);
    setEditDate(item.reservation_date);
    setEditSlot(item.time_slot);
    setEditPartySize(item.party_size);
    setEditSeating(item.seating_preference ?? "");
    setEditNotes(item.notes ?? "");
  };

  const saveEdit = async (id: string) => {
    setUpdatingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/admin/reservations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantId,
          reservation_date: editDate,
          time_slot: editSlot,
          party_size: editPartySize,
          seating_preference: editSeating,
          notes: editNotes,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error ?? "Unable to save reservation changes.");
        return;
      }
      setEditingId(null);
      await refreshReservations();
    } catch {
      setError("Network error while saving changes.");
    } finally {
      setUpdatingId(null);
    }
  };

  const pendingCount = reservations.filter((r) => r.status === "pending").length;
  const confirmedCount = reservations.filter(
    (r) => r.status === "confirmed"
  ).length;
  const completedCount = reservations.filter(
    (r) => r.status === "completed"
  ).length;

  const q = searchQuery.trim().toLowerCase();
  const visible = reservations.filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    if (dateFilter && r.reservation_date !== dateFilter) return false;
    if (q) {
      const hay = [
        r.reservation_ref ?? "",
        r.guest_name,
        r.guest_phone,
        r.guest_email ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
            Total Bookings
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
            {reservations.length}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-300/70 bg-amber-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-amber-800">
            Pending
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-amber-950">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-emerald-300/70 bg-emerald-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-emerald-800">
            Confirmed
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-emerald-950">
            {confirmedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-sky-300/70 bg-sky-50/70 p-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-sky-800">
            Completed
          </p>
          <p className="mt-1 font-serif text-3xl font-semibold text-sky-950">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-cream-300 bg-cream-50 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by ref (RES-...), guest name, phone, or email..."
              className="w-full rounded-lg border border-cream-300 bg-cream-100/70 py-2 pl-9 pr-3 text-xs text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              aria-label="Filter by reservation date"
              className="rounded-lg border border-cream-300 bg-cream-100/70 px-3 py-2 text-xs text-ink"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="text-xs font-semibold text-maroon-900 underline"
              >
                Clear Date
              </button>
            )}
            <button
              type="button"
              onClick={() => void refreshReservations()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-full border border-maroon-900/25 bg-cream-100 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 hover:bg-cream-200 disabled:opacity-60"
            >
              <RefreshCw
                className={cn("h-3.5 w-3.5", loading && "animate-spin")}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors",
                statusFilter === tab.id
                  ? "border-maroon-900 bg-maroon-900 text-cream-50"
                  : "border-cream-300 bg-cream-100/60 text-maroon-900 hover:border-gold-400"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-maroon-600/40 bg-maroon-100 px-4 py-3 text-sm text-maroon-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-cream-300 bg-cream-50 px-6 py-12 text-center text-sm text-ink-muted">
          No reservations match your current filters.
        </div>
      ) : (
        <ul className="space-y-4">
          {visible.map((resItem) => {
            const nextStatuses = getAllowedNextReservationStatuses(
              resItem.status,
              role
            );
            const isEditing = editingId === resItem.id;
            const isUpdating = updatingId === resItem.id;

            return (
              <li
                key={resItem.id}
                className="rounded-2xl border border-cream-300 bg-cream-50 p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-cream-200 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-2xl font-semibold text-maroon-900">
                        {resItem.reservation_ref ?? resItem.id.slice(0, 8)}
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em]",
                          STATUS_BADGE[resItem.status]
                        )}
                      >
                        {RESERVATION_STATUS_LABELS[resItem.status]}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      <strong className="text-maroon-900">
                        {resItem.guest_name}
                      </strong>{" "}
                      · +91 {resItem.guest_phone}
                      {resItem.guest_email ? ` · ${resItem.guest_email}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-ink">
                      {resItem.reservation_date} at{" "}
                      <strong>{formatTimeSlotLabel(resItem.time_slot)} IST</strong>{" "}
                      · <strong>{resItem.party_size}</strong>{" "}
                      {resItem.party_size === 1 ? "Guest" : "Guests"}
                      {resItem.seating_preference
                        ? ` · Seating: ${resItem.seating_preference}`
                        : ""}
                    </p>
                    {resItem.notes && (
                      <p className="mt-1 text-xs italic text-maroon-800">
                        Special request: {resItem.notes}
                      </p>
                    )}
                    {resItem.status_reason && (
                      <p className="mt-1 text-xs text-ink-muted">
                        Status note: {resItem.status_reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {nextStatuses.map((next) => (
                      <button
                        key={next}
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void handleStatusChange(resItem.id, next)}
                        className={cn(
                          "rounded-full px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] transition-colors disabled:opacity-50",
                          next === "rejected" || next === "cancelled"
                            ? "border border-rose-300 bg-rose-50 text-rose-900 hover:bg-rose-100"
                            : "bg-maroon-900 text-cream-50 hover:bg-maroon-800"
                        )}
                      >
                        {next === "confirmed"
                          ? "Confirm"
                          : next === "rejected"
                            ? "Reject"
                            : next === "cancelled"
                              ? "Cancel"
                              : "Complete"}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() =>
                        isEditing ? setEditingId(null) : startEdit(resItem)
                      }
                      className="rounded-full border border-cream-300 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 hover:border-gold-400"
                    >
                      {isEditing ? "Close Edit" : "Edit Details"}
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-cream-300 bg-cream-100/70 p-4 sm:grid-cols-4">
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-maroon-900">
                        Date
                      </label>
                      <input
                        type="date"
                        value={editDate}
                        onChange={(e) => setEditDate(e.target.value)}
                        className="w-full rounded border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-maroon-900">
                        Time Slot (HH:MM)
                      </label>
                      <input
                        type="text"
                        value={editSlot}
                        onChange={(e) => setEditSlot(e.target.value)}
                        placeholder="19:30"
                        className="w-full rounded border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-maroon-900">
                        Guests
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={30}
                        value={editPartySize}
                        onChange={(e) => setEditPartySize(Number(e.target.value))}
                        className="w-full rounded border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-maroon-900">
                        Seating / Table
                      </label>
                      <input
                        type="text"
                        value={editSeating}
                        onChange={(e) => setEditSeating(e.target.value)}
                        placeholder="e.g. Window Table 4"
                        className="w-full rounded border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="mb-1 block text-[10px] font-semibold uppercase tracking-[0.12em] text-maroon-900">
                        Notes
                      </label>
                      <input
                        type="text"
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="w-full rounded border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                    <div className="flex items-end">
                      <button
                        type="button"
                        disabled={isUpdating}
                        onClick={() => void saveEdit(resItem.id)}
                        className="w-full rounded-full bg-gold-400 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-950 hover:bg-gold-300 disabled:opacity-50"
                      >
                        Save Changes
                      </button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
