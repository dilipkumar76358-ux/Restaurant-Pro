import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Building2,
  Users,
  Settings,
  ScrollText,
  ArrowLeft,
  ShieldAlert,
  Lock,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { SuperAdminDashboardClient } from "@/components/super-admin/SuperAdminDashboardClient";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthorizedUserContext, formatRoleLabel } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getPlatformBaseDomain } from "@/lib/tenant";
import type {
  AdminAuditLogRecord,
  PlatformSettingsRecord,
  RestaurantStatus,
  SuperAdminPlatformStats,
  SuperAdminRestaurantSummary,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Platform Super Admin",
  description:
    "Central RestaurantPro multi-restaurant SaaS console strictly restricted to Platform Super Admin.",
};

export const dynamic = "force-dynamic";

export default async function SuperAdminPage() {
  const baseDomain = getPlatformBaseDomain();

  if (!isSupabaseConfigured()) {
    return (
      <div className="bg-cream-100 pb-20">
        <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-950 py-16 text-cream-50 lg:py-20">
          <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
          <Container className="relative z-10">
            <SectionHeading
              eyebrow="Phase 5 · SaaS Console"
              title="Platform Super Admin"
              tone="dark"
              description="Manage multiple restaurants, administrator roles, domains, platform settings, and audit logs from one central dashboard."
            />
          </Container>
        </section>

        <Container className="pt-10">
          <PlaceholderBanner
            badge="Supabase Setup Required"
            title="Connect Supabase Credentials to Activate Super Admin"
            description="No Supabase URL or anon key was found in .env.local. Run migrations 0001, 0002, and 0003_saas_multi_tenant.sql, then promote your account via SQL Editor (see SUPABASE_SETUP.md & MULTI_TENANT_GUIDE.md)."
          />

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {[
              { icon: Building2, title: "Multi-Restaurant Registry", desc: "Add, edit, activate, or suspend restaurants and manage planned subdomains." },
              { icon: Users, title: "Role & Admin Control", desc: "Assign restaurant_admin, restaurant_manager, and kitchen_staff roles per tenant." },
              { icon: Settings, title: "Platform Settings", desc: "Configure SaaS base domain, default plan tier, onboarding, and announcements." },
              { icon: ScrollText, title: "Audit Activity Logs", desc: "Review immutable records of privileged administrative actions." },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-xl border border-cream-300 bg-cream-50 p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon-900 text-gold-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Lock className="h-4 w-4 text-gold-600" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/login?next=/super-admin"
              className="rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
            >
              Sign In
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-maroon-800/35 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:bg-cream-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Return Home
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    redirect("/login?next=/super-admin");
  }

  // Strictly block ALL non-super-admins (including restaurant_admin!)
  if (!ctx.isSuperAdmin) {
    return (
      <div className="bg-cream-100 pb-20">
        <Container className="pt-20">
          <div className="mx-auto max-w-lg rounded-2xl border border-maroon-600/35 bg-cream-50 p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-maroon-100 text-maroon-800">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-maroon-900">
              Super Admin Access Required
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Your account (<strong>{ctx.email}</strong>) has the{" "}
              <strong>{formatRoleLabel(ctx.effectiveRole)}</strong> role and
              cannot access platform-wide SaaS controls.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/admin"
                className="rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
              >
                Restaurant Admin
              </Link>
              <Link
                href="/"
                className="rounded-full border border-maroon-800/35 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:bg-cream-200"
              >
                Return Home
              </Link>
            </div>
          </div>
        </Container>
      </div>
    );
  }

  const supabase = await createSupabaseServerClient();

  const [restRes, itemsRes, staffRes, profilesCountRes, settingsRes, logsRes] =
    await Promise.all([
      supabase!.from("restaurants").select("*").order("created_at", { ascending: false }),
      supabase!.from("menu_items").select("restaurant_id"),
      supabase!
        .from("restaurant_staff")
        .select(
          "id, restaurant_id, user_id, role, is_active, created_at, restaurant:restaurants(id, name, slug, city)"
        )
        .order("created_at", { ascending: false }),
      supabase!.from("profiles").select("id", { count: "exact", head: true }),
      supabase!.from("platform_settings").select("*").eq("key", "default").maybeSingle(),
      supabase!
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

  const itemCounts = new Map<string, number>();
  for (const row of itemsRes.data ?? []) {
    itemCounts.set(row.restaurant_id, (itemCounts.get(row.restaurant_id) ?? 0) + 1);
  }
  const staffCounts = new Map<string, number>();
  for (const row of staffRes.data ?? []) {
    if (row.is_active) {
      staffCounts.set(row.restaurant_id, (staffCounts.get(row.restaurant_id) ?? 0) + 1);
    }
  }

  const restaurants: SuperAdminRestaurantSummary[] = (restRes.data ?? []).map((r) => ({
    ...r,
    status: (r.status ?? (r.is_active ? "active" : "suspended")) as RestaurantStatus,
    menu_item_count: itemCounts.get(r.id) ?? 0,
    staff_count: staffCounts.get(r.id) ?? 0,
  }));

  const staffUserIds = Array.from(new Set((staffRes.data ?? []).map((s) => s.user_id)));
  const profileMap = new Map<string, { email: string; full_name: string }>();
  if (staffUserIds.length > 0) {
    const { data: profiles } = await supabase!
      .from("profiles")
      .select("id, email, full_name")
      .in("id", staffUserIds);
    for (const p of profiles ?? []) {
      profileMap.set(p.id, { email: p.email, full_name: p.full_name });
    }
  }

  const staffRows = (staffRes.data ?? []).map((s) => ({
    ...s,
    restaurant: Array.isArray(s.restaurant) ? s.restaurant[0] : s.restaurant,
    profile: profileMap.get(s.user_id) ?? { email: "Unknown", full_name: "" },
  }));

  const stats: SuperAdminPlatformStats = {
    totalRestaurants: restaurants.length,
    activeRestaurants: restaurants.filter((r) => r.status === "active").length,
    onboardingRestaurants: restaurants.filter((r) => r.status === "onboarding").length,
    suspendedRestaurants: restaurants.filter((r) => r.status === "suspended").length,
    totalMenuItems: (itemsRes.data ?? []).length,
    totalStaffAssignments: (staffRes.data ?? []).filter((s) => s.is_active).length,
    totalProfiles: profilesCountRes.count ?? 0,
  };

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-950 py-14 text-cream-50 lg:py-16">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="RestaurantPro SaaS Platform"
            title="Platform Super Admin"
            tone="dark"
            description="Centralized multi-restaurant management, role assignments, platform configuration, and audit activity."
          />
        </Container>
      </section>

      <Container className="pt-10">
        <SuperAdminDashboardClient
          userEmail={ctx.email}
          baseDomain={baseDomain}
          initialStats={stats}
          initialRestaurants={restaurants}
          initialStaff={staffRows}
          initialSettings={(settingsRes.data ?? null) as PlatformSettingsRecord | null}
          initialLogs={(logsRes.data ?? []) as AdminAuditLogRecord[]}
        />
      </Container>
    </div>
  );
}
