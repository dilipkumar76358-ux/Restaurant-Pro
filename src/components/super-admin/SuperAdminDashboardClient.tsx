"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Building2,
  Users,
  Settings,
  ScrollText,
  Plus,
  Pencil,
  PauseCircle,
  PlayCircle,
  Trash2,
  Search,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Crown,
} from "lucide-react";
import type {
  AdminAuditLogRecord,
  PlatformSettingsRecord,
  RestaurantStatus,
  SuperAdminPlatformStats,
  SuperAdminRestaurantSummary,
} from "@/types/database";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { cn } from "@/lib/utils";

type TabId = "restaurants" | "staff" | "settings" | "logs";

interface StaffRow {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: "restaurant_admin" | "restaurant_manager" | "kitchen_staff";
  is_active: boolean;
  created_at?: string;
  restaurant?: { id: string; name: string; slug: string; city: string };
  profile?: { email: string; full_name: string };
}

interface SuperAdminDashboardClientProps {
  userEmail: string;
  baseDomain: string;
  initialStats: SuperAdminPlatformStats;
  initialRestaurants: SuperAdminRestaurantSummary[];
  initialStaff: StaffRow[];
  initialSettings: PlatformSettingsRecord | null;
  initialLogs: AdminAuditLogRecord[];
}

const STATUS_STYLES: Record<RestaurantStatus, string> = {
  active: "border-emerald-200 bg-emerald-50 text-emerald-900",
  onboarding: "border-amber-200 bg-amber-50 text-amber-900",
  suspended: "border-maroon-600/35 bg-maroon-100 text-maroon-900",
};

export function SuperAdminDashboardClient({
  userEmail,
  baseDomain,
  initialStats,
  initialRestaurants,
  initialStaff,
  initialSettings,
  initialLogs,
}: SuperAdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<TabId>("restaurants");
  const [restaurants, setRestaurants] = useState(initialRestaurants);
  const [staffRows, setStaffRows] = useState(initialStaff);
  const [logs, setLogs] = useState(initialLogs);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | RestaurantStatus>("all");

  // New / Edit restaurant form
  const [showRestForm, setShowRestForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [restName, setRestName] = useState("");
  const [restSlug, setRestSlug] = useState("");
  const [restCity, setRestCity] = useState("");
  const [restState, setRestState] = useState("Andhra Pradesh");
  const [restSubdomain, setRestSubdomain] = useState("");
  const [restDomain, setRestDomain] = useState("");
  const [restEmail, setRestEmail] = useState("");
  const [restPhone, setRestPhone] = useState("");
  const [restPlan, setRestPlan] = useState("standard");
  const [restStatus, setRestStatus] = useState<RestaurantStatus>("active");
  const [savingRest, setSavingRest] = useState(false);

  // Staff assignment form
  const [staffEmail, setStaffEmail] = useState("");
  const [staffRestId, setStaffRestId] = useState(initialRestaurants[0]?.id ?? "");
  const [staffRole, setStaffRole] = useState<"restaurant_admin" | "restaurant_manager" | "kitchen_staff">("restaurant_admin");
  const [savingStaff, setSavingStaff] = useState(false);

  // Platform settings form
  const [platformName, setPlatformName] = useState(initialSettings?.platform_name ?? "RestaurantPro");
  const [cfgBaseDomain, setCfgBaseDomain] = useState(initialSettings?.base_domain ?? baseDomain);
  const [supportEmail, setSupportEmail] = useState(initialSettings?.support_email ?? "");
  const [defaultPlan, setDefaultPlan] = useState(initialSettings?.default_plan_tier ?? "standard");
  const [allowOnboarding, setAllowOnboarding] = useState(initialSettings?.allow_new_restaurant_onboarding ?? true);
  const [maintenanceMode, setMaintenanceMode] = useState(initialSettings?.maintenance_mode ?? false);
  const [platformAnnouncement, setPlatformAnnouncement] = useState(initialSettings?.announcement_text ?? "");
  const [savingSettings, setSavingSettings] = useState(false);

  const liveStats = useMemo(() => {
    const active = restaurants.filter((r) => r.status === "active").length;
    const onboarding = restaurants.filter((r) => r.status === "onboarding").length;
    const suspended = restaurants.filter((r) => r.status === "suspended").length;
    return {
      ...initialStats,
      totalRestaurants: restaurants.length,
      activeRestaurants: active,
      onboardingRestaurants: onboarding,
      suspendedRestaurants: suspended,
      totalStaffAssignments: staffRows.filter((s) => s.is_active).length,
    };
  }, [initialStats, restaurants, staffRows]);

  const filteredRestaurants = useMemo(() => {
    const q = search.trim().toLowerCase();
    return restaurants.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (!q) return true;
      return [r.name, r.slug, r.city, r.state, r.subdomain ?? "", r.primary_domain ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [restaurants, search, statusFilter]);

  const openCreateRestaurant = () => {
    setEditingId(null);
    setRestName("");
    setRestSlug("");
    setRestCity("");
    setRestState("Andhra Pradesh");
    setRestSubdomain("");
    setRestDomain("");
    setRestEmail("");
    setRestPhone("");
    setRestPlan(defaultPlan);
    setRestStatus("onboarding");
    setShowRestForm(true);
    setNotice(null);
  };

  const openEditRestaurant = (r: SuperAdminRestaurantSummary) => {
    setEditingId(r.id);
    setRestName(r.name);
    setRestSlug(r.slug);
    setRestCity(r.city);
    setRestState(r.state);
    setRestSubdomain(r.subdomain ?? "");
    setRestDomain(r.primary_domain ?? "");
    setRestEmail(r.contact_email ?? "");
    setRestPhone(r.contact_phone ?? "");
    setRestPlan(r.plan_tier ?? "standard");
    setRestStatus(r.status);
    setShowRestForm(true);
    setNotice(null);
  };

  const handleSaveRestaurant = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRest(true);
    setNotice(null);
    try {
      const url = editingId
        ? `/api/super-admin/restaurants/${editingId}`
        : "/api/super-admin/restaurants";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: restName,
          slug: restSlug || undefined,
          city: restCity,
          state: restState,
          subdomain: restSubdomain,
          primary_domain: restDomain,
          contact_email: restEmail,
          contact_phone: restPhone,
          plan_tier: restPlan,
          status: restStatus,
          create_starter_categories: !editingId,
        }),
      });
      const data = (await res.json()) as {
        restaurant?: SuperAdminRestaurantSummary;
        error?: string;
      };
      if (!res.ok || !data.restaurant) {
        setNotice({ type: "err", text: data.error ?? "Could not save restaurant." });
        return;
      }

      if (editingId) {
        setRestaurants((prev) =>
          prev.map((r) => (r.id === editingId ? { ...r, ...data.restaurant! } : r))
        );
        setNotice({ type: "ok", text: `Updated "${data.restaurant.name}".` });
      } else {
        setRestaurants((prev) => [data.restaurant!, ...prev]);
        setLogs((prev) => [
          {
            id: `local-${Date.now()}`,
            actor_user_id: null,
            actor_email: userEmail,
            actor_role: "platform_super_admin",
            restaurant_id: data.restaurant!.id,
            action: "restaurant.created",
            entity_type: "restaurant",
            entity_id: data.restaurant!.id,
            summary: `Created restaurant "${data.restaurant!.name}" (${data.restaurant!.city}).`,
            created_at: new Date().toISOString(),
          },
          ...prev,
        ]);
        setNotice({
          type: "ok",
          text: `Created "${data.restaurant.name}" with default settings and 7 starter categories.`,
        });
      }
      setShowRestForm(false);
    } finally {
      setSavingRest(false);
    }
  };

  const toggleRestaurantStatus = async (r: SuperAdminRestaurantSummary) => {
    const nextStatus: RestaurantStatus =
      r.status === "suspended" ? "active" : "suspended";
    const reason =
      nextStatus === "suspended"
        ? window.prompt(`Optional reason for suspending "${r.name}":`, "") ?? ""
        : "";

    setNotice(null);
    const res = await fetch(`/api/super-admin/restaurants/${r.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus, suspended_reason: reason }),
    });
    const data = (await res.json()) as { restaurant?: SuperAdminRestaurantSummary; error?: string };
    if (!res.ok || !data.restaurant) {
      setNotice({ type: "err", text: data.error ?? "Status update failed." });
      return;
    }

    setRestaurants((prev) =>
      prev.map((row) =>
        row.id === r.id
          ? {
              ...row,
              status: nextStatus,
              is_active: nextStatus === "active",
              suspended_reason: reason,
            }
          : row
      )
    );
    setNotice({
      type: "ok",
      text: `${r.name} is now ${nextStatus.toUpperCase()}.`,
    });
  };

  const handleAssignStaff = async (e: FormEvent) => {
    e.preventDefault();
    setSavingStaff(true);
    setNotice(null);
    try {
      const res = await fetch("/api/super-admin/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: staffRestId,
          email: staffEmail,
          role: staffRole,
        }),
      });
      const data = (await res.json()) as { assignment?: StaffRow; error?: string };
      if (!res.ok || !data.assignment) {
        setNotice({ type: "err", text: data.error ?? "Failed to assign role." });
        return;
      }

      setStaffRows((prev) => {
        const withoutDup = prev.filter((row) => row.id !== data.assignment!.id);
        return [data.assignment!, ...withoutDup];
      });
      setStaffEmail("");
      setNotice({
        type: "ok",
        text: `Assigned ${data.assignment.profile?.email ?? staffEmail} as ${staffRole}.`,
      });
    } finally {
      setSavingStaff(false);
    }
  };

  const handleRemoveStaff = async (id: string) => {
    if (!window.confirm("Remove this staff assignment?")) return;
    const res = await fetch(`/api/super-admin/staff/${id}`, { method: "DELETE" });
    if (res.ok) {
      setStaffRows((prev) => prev.filter((row) => row.id !== id));
      setNotice({ type: "ok", text: "Staff assignment removed." });
    }
  };

  const handleToggleStaffActive = async (row: StaffRow) => {
    const res = await fetch(`/api/super-admin/staff/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_active: !row.is_active }),
    });
    if (res.ok) {
      setStaffRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, is_active: !r.is_active } : r))
      );
    }
  };

  const handleSavePlatformSettings = async (e: FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setNotice(null);
    try {
      const res = await fetch("/api/super-admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          platform_name: platformName,
          base_domain: cfgBaseDomain,
          support_email: supportEmail,
          default_plan_tier: defaultPlan,
          allow_new_restaurant_onboarding: allowOnboarding,
          maintenance_mode: maintenanceMode,
          announcement_text: platformAnnouncement,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error ?? "Failed to save settings." });
        return;
      }
      setNotice({ type: "ok", text: "Platform-wide settings saved." });
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Executive Header Bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gold-400/45 bg-maroon-950 p-5 text-cream-50 shadow-sm sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-400/55 bg-maroon-900 text-gold-300">
            <Crown className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-cream-50">{userEmail}</p>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300">
              Platform Super Admin · Multi-Tenant Console
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin"
            className="rounded-full border border-gold-400/60 px-4 py-2 text-xs font-semibold uppercase tracking-[0.13em] text-gold-200 hover:bg-gold-400/15"
          >
            Restaurant Admin
          </Link>
          <LogoutButton className="border-gold-400/40 text-cream-100 hover:bg-maroon-800 hover:text-cream-50" />
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Restaurants", value: liveStats.totalRestaurants },
          { label: "Active", value: liveStats.activeRestaurants },
          { label: "Onboarding", value: liveStats.onboardingRestaurants },
          { label: "Suspended", value: liveStats.suspendedRestaurants },
          { label: "Menu Items", value: liveStats.totalMenuItems },
          { label: "Active Staff", value: liveStats.totalStaffAssignments },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-xl border border-cream-300 bg-cream-50 p-4 shadow-sm"
          >
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-600">
              {kpi.label}
            </p>
            <p className="mt-1 font-serif text-3xl font-semibold text-maroon-900">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Super admin sections"
        className="flex flex-wrap gap-2 border-b border-cream-300 pb-4"
      >
        {(
          [
            { id: "restaurants", label: "Restaurants", icon: Building2 },
            { id: "staff", label: "Administrators & Roles", icon: Users },
            { id: "settings", label: "Platform Settings", icon: Settings },
            { id: "logs", label: "Activity Logs", icon: ScrollText },
          ] as const
        ).map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.13em] transition-colors",
                active
                  ? "border-maroon-900 bg-maroon-900 text-cream-50"
                  : "border-cream-300 bg-cream-50 text-maroon-900 hover:border-gold-400"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          role={notice.type === "err" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-maroon-600/40 bg-maroon-100 text-maroon-900"
          )}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {notice.text}
        </div>
      )}

      {/* ─── TAB 1: RESTAURANTS ─────────────────────────────────────────────── */}
      {activeTab === "restaurants" && (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:max-w-xs">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gold-600" aria-hidden="true" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search restaurants or domain..."
                  className="w-full rounded-full border border-cream-300 bg-cream-50 py-2 pl-9 pr-3 text-sm"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as "all" | RestaurantStatus)}
                className="rounded-full border border-cream-300 bg-cream-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
              >
                <option value="all">All Statuses</option>
                <option value="active">Active</option>
                <option value="onboarding">Onboarding</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>

            <button
              type="button"
              onClick={openCreateRestaurant}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
            >
              <Plus className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Add Restaurant
            </button>
          </div>

          {showRestForm && (
            <form
              onSubmit={handleSaveRestaurant}
              className="rounded-2xl border border-gold-400/50 bg-cream-50 p-6 shadow-md"
            >
              <h3 className="mb-4 font-serif text-2xl font-semibold text-maroon-900">
                {editingId ? "Edit Restaurant" : "Register New Restaurant"}
              </h3>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <input
                  required
                  placeholder="Restaurant Name *"
                  value={restName}
                  onChange={(e) => setRestName(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Slug (auto if blank)"
                  disabled={Boolean(editingId)}
                  value={restSlug}
                  onChange={(e) => setRestSlug(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
                />
                <select
                  value={restStatus}
                  onChange={(e) => setRestStatus(e.target.value as RestaurantStatus)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                >
                  <option value="active">Active</option>
                  <option value="onboarding">Onboarding</option>
                  <option value="suspended">Suspended</option>
                </select>
                <input
                  required
                  placeholder="City *"
                  value={restCity}
                  onChange={(e) => setRestCity(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
                <input
                  required
                  placeholder="State *"
                  value={restState}
                  onChange={(e) => setRestState(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
                <select
                  value={restPlan}
                  onChange={(e) => setRestPlan(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                >
                  <option value="starter">Starter Plan</option>
                  <option value="standard">Standard Plan</option>
                  <option value="enterprise">Enterprise Plan</option>
                </select>
                <input
                  placeholder={`Subdomain (e.g. spice-hub → .${cfgBaseDomain})`}
                  value={restSubdomain}
                  onChange={(e) => setRestSubdomain(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Custom domain (optional)"
                  value={restDomain}
                  onChange={(e) => setRestDomain(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  placeholder="Contact Email"
                  value={restEmail}
                  onChange={(e) => setRestEmail(e.target.value)}
                  className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
                />
              </div>

              <div className="mt-5 flex gap-3">
                <button
                  type="submit"
                  disabled={savingRest}
                  className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800 disabled:opacity-60"
                >
                  {savingRest && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
                  {editingId ? "Save Changes" : "Create Restaurant"}
                </button>
                <button
                  type="button"
                  onClick={() => setShowRestForm(false)}
                  className="rounded-full border border-cream-300 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted hover:bg-cream-200"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-cream-50 shadow-sm">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream-100/80 text-[11px] font-semibold uppercase tracking-[0.14em] text-maroon-900">
                <tr>
                  <th className="px-4 py-3.5">Restaurant</th>
                  <th className="px-4 py-3.5">Planned Domain</th>
                  <th className="px-4 py-3.5">Plan</th>
                  <th className="px-4 py-3.5">Menu / Staff</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {filteredRestaurants.map((r) => (
                  <tr key={r.id} className="hover:bg-cream-100/50">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-maroon-900">{r.name}</div>
                      <div className="text-xs text-ink-muted">
                        {r.city}, {r.state} · <code className="text-[11px]">{r.slug}</code>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-ink-muted">
                      {r.primary_domain ||
                        (r.subdomain ? `${r.subdomain}.${cfgBaseDomain}` : "—")}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase tracking-wide text-gold-600">
                      {r.plan_tier ?? "standard"}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink-muted">
                      {r.menu_item_count} dishes · {r.staff_count} staff
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                          STATUS_STYLES[r.status]
                        )}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <Link
                          href={`/admin?restaurant=${encodeURIComponent(r.slug)}`}
                          title="Open Restaurant Admin"
                          className="rounded-md border border-cream-300 p-1.5 text-maroon-900 hover:bg-cream-200"
                        >
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </Link>
                        <button
                          type="button"
                          title="Edit restaurant"
                          onClick={() => openEditRestaurant(r)}
                          className="rounded-md border border-cream-300 p-1.5 text-maroon-900 hover:bg-cream-200"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          title={r.status === "suspended" ? "Activate restaurant" : "Suspend restaurant"}
                          onClick={() => toggleRestaurantStatus(r)}
                          className="rounded-md border border-cream-300 p-1.5 text-maroon-900 hover:bg-cream-200"
                        >
                          {r.status === "suspended" ? (
                            <PlayCircle className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
                          ) : (
                            <PauseCircle className="h-3.5 w-3.5 text-maroon-700" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── TAB 2: ADMINISTRATORS & ROLES ─────────────────────────────────── */}
      {activeTab === "staff" && (
        <div className="space-y-6">
          <form
            onSubmit={handleAssignStaff}
            className="grid grid-cols-1 gap-3 rounded-2xl border border-cream-300 bg-cream-50 p-5 md:grid-cols-4"
          >
            <input
              required
              type="email"
              placeholder="Registered user email"
              value={staffEmail}
              onChange={(e) => setStaffEmail(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <select
              required
              value={staffRestId}
              onChange={(e) => setStaffRestId(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            >
              {restaurants.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} ({r.city})
                </option>
              ))}
            </select>
            <select
              value={staffRole}
              onChange={(e) =>
                setStaffRole(
                  e.target.value as
                    | "restaurant_admin"
                    | "restaurant_manager"
                    | "kitchen_staff"
                )
              }
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            >
              <option value="restaurant_admin">Restaurant Admin</option>
              <option value="restaurant_manager">Restaurant Manager</option>
              <option value="kitchen_staff">Kitchen Staff</option>
            </select>
            <button
              type="submit"
              disabled={savingStaff}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-maroon-900 px-5 py-2 text-xs font-semibold uppercase tracking-[0.13em] text-cream-50 hover:bg-maroon-800 disabled:opacity-60"
            >
              {savingStaff && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              Assign Role
            </button>
          </form>

          <p className="text-xs text-ink-muted">
            Note: The user must register as a customer first at <code className="rounded bg-cream-200 px-1.5 py-0.5">/register</code>. Platform Super Admin access cannot be granted through this form or public registration.
          </p>

          <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-cream-50 shadow-sm">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-cream-200 bg-cream-100/80 text-[11px] font-semibold uppercase tracking-[0.14em] text-maroon-900">
                <tr>
                  <th className="px-4 py-3.5">User</th>
                  <th className="px-4 py-3.5">Restaurant</th>
                  <th className="px-4 py-3.5">Role</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200">
                {staffRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-sm text-ink-muted">
                      No restaurant staff assigned yet.
                    </td>
                  </tr>
                ) : (
                  staffRows.map((row) => (
                    <tr key={row.id}>
                      <td className="px-4 py-3">
                        <div className="font-medium text-maroon-900">
                          {row.profile?.email ?? row.user_id}
                        </div>
                        {row.profile?.full_name && (
                          <div className="text-xs text-ink-muted">{row.profile.full_name}</div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-ink-muted">
                        {row.restaurant?.name ?? row.restaurant_id}
                      </td>
                      <td className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gold-600">
                        {row.role.replaceAll("_", " ")}
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => handleToggleStaffActive(row)}
                          className={cn(
                            "rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                            row.is_active
                              ? "bg-emerald-100 text-emerald-900"
                              : "bg-stone-200 text-stone-700"
                          )}
                        >
                          {row.is_active ? "Active" : "Disabled"}
                        </button>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleRemoveStaff(row.id)}
                          aria-label="Remove staff assignment"
                          className="rounded-md p-1.5 text-maroon-700 hover:bg-maroon-100"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ─── TAB 3: PLATFORM SETTINGS ──────────────────────────────────────── */}
      {activeTab === "settings" && (
        <form
          onSubmit={handleSavePlatformSettings}
          className="space-y-5 rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-8"
        >
          <h2 className="font-serif text-3xl font-semibold text-maroon-900">
            Platform Settings
          </h2>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Platform Name
              </label>
              <input
                value={platformName}
                onChange={(e) => setPlatformName(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Base SaaS Domain (for subdomains)
              </label>
              <input
                value={cfgBaseDomain}
                onChange={(e) => setCfgBaseDomain(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Support Email
              </label>
              <input
                type="email"
                value={supportEmail}
                onChange={(e) => setSupportEmail(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Default Plan Tier
              </label>
              <select
                value={defaultPlan}
                onChange={(e) => setDefaultPlan(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              >
                <option value="starter">Starter</option>
                <option value="standard">Standard</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
                Platform Announcement
              </label>
              <input
                value={platformAnnouncement}
                onChange={(e) => setPlatformAnnouncement(e.target.value)}
                className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex flex-wrap gap-6 md:col-span-2 text-sm font-medium text-maroon-900">
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={allowOnboarding}
                  onChange={(e) => setAllowOnboarding(e.target.checked)}
                />
                Allow New Restaurant Onboarding
              </label>
              <label className="inline-flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={maintenanceMode}
                  onChange={(e) => setMaintenanceMode(e.target.checked)}
                />
                Maintenance Mode Flag
              </label>
            </div>
          </div>

          <button
            type="submit"
            disabled={savingSettings}
            className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800 disabled:opacity-60"
          >
            {savingSettings && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            Save Platform Settings
          </button>
        </form>
      )}

      {/* ─── TAB 4: ACTIVITY LOGS ──────────────────────────────────────────── */}
      {activeTab === "logs" && (
        <div className="overflow-x-auto rounded-2xl border border-cream-300 bg-cream-50 shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-cream-200 bg-cream-100/80 text-[11px] font-semibold uppercase tracking-[0.14em] text-maroon-900">
              <tr>
                <th className="px-4 py-3.5">Time</th>
                <th className="px-4 py-3.5">Actor</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-sm text-ink-muted">
                    No administrative activity logged yet.
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id}>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-ink-muted">
                      {new Date(log.created_at).toLocaleString("en-IN")}
                    </td>
                    <td className="px-4 py-3 text-xs font-medium text-maroon-900">
                      {log.actor_email || "System"}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-gold-600">
                      {log.action}
                    </td>
                    <td className="px-4 py-3 text-xs text-ink">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
