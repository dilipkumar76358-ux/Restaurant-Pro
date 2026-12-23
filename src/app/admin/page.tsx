import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  UtensilsCrossed,
  Tag,
  Settings,
  ArrowLeft,
  ShieldAlert,
  Lock,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  formatRoleLabel,
  getAuthorizedUserContext,
  isAnyStaffRole,
} from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type {
  BannerRecord,
  CouponRecord,
  DbMenuCategory,
  DbMenuItem,
  OrderRecord,
  OrderReportStats,
  PromotionRecord,
  RestaurantSettingsRecord,
  TableReservationRecord,
} from "@/types/database";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description:
    "Role-protected RestaurantPro admin dashboard for managing Pista House Kurnool menu items, offers, banners, and restaurant settings.",
};

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ restaurant?: string }>;
}) {
  const params = await searchParams;
  // 1. Honest unconfigured state (never invent credentials or mock admin access)
  if (!isSupabaseConfigured()) {
    return (
      <div className="bg-cream-100 pb-20">
        <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
          <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
          <Container className="relative z-10">
            <SectionHeading
              eyebrow="Phase 4 · Admin System"
              title="Admin Dashboard"
              tone="dark"
              description="Database-driven menu, promotion, banner, and settings management protected by Supabase Auth and Row Level Security."
            />
          </Container>
        </section>

        <Container className="pt-10">
          <PlaceholderBanner
            badge="Supabase Setup Required"
            title="Connect Supabase Credentials to Enable Admin Editing"
            description="No Supabase URL or anon key was found in .env.local. Follow SUPABASE_SETUP.md to create your project, add environment variables, run the SQL migrations (0001_schema_and_rls.sql & 0002_storage.sql), and assign your first admin role."
          />

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              {
                icon: UtensilsCrossed,
                title: "Menu & Image Manager",
                desc: "Add/edit/delete dishes, toggle veg/non-veg & availability, publish/unpublish, and upload photos to Supabase Storage.",
              },
              {
                icon: Tag,
                title: "Offers, Coupons & Banners",
                desc: "Create festival discounts, coupon codes, date windows, and promotional homepage banners.",
              },
              {
                icon: Settings,
                title: "Restaurant Settings",
                desc: "Update branch contact info, delivery/takeaway toggles, fees, and homepage announcements.",
              },
            ].map((mod) => {
              const Icon = mod.icon;
              return (
                <div
                  key={mod.title}
                  className="rounded-xl border border-cream-300 bg-cream-50 p-6"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-maroon-900 text-gold-300">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <Lock className="h-4 w-4 text-gold-600" aria-hidden="true" />
                  </div>
                  <h2 className="mt-4 font-serif text-2xl font-semibold text-maroon-900">
                    {mod.title}
                  </h2>
                  <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                    {mod.desc}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/login?next=/admin"
              className="rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
            >
              Go to Sign In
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

  // 2. Server-side authentication check
  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    redirect("/login?next=/admin");
  }

  // 3. Server-side RBAC check — customers never see admin tools
  if (!isAnyStaffRole(ctx) || !ctx.primaryRestaurantId) {
    return (
      <div className="bg-cream-100 pb-20">
        <Container className="pt-20">
          <div className="mx-auto max-w-lg rounded-2xl border border-maroon-600/35 bg-cream-50 p-8 text-center shadow-sm">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-maroon-100 text-maroon-800">
              <ShieldAlert className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-serif text-3xl font-semibold text-maroon-900">
              Access Restricted
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-ink-muted">
              Your account (<strong>{ctx.email}</strong>) is signed in with the{" "}
              <strong>{formatRoleLabel(ctx.effectiveRole)}</strong> role and does
              not have permission to access the restaurant admin workspace.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Link
                href="/account"
                className="rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
              >
                My Account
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

  // 4. Resolve strictly authorized restaurant list for tenant isolation
  const supabase = await createSupabaseServerClient();

  let availableRestaurants: Array<{ id: string; slug: string; name: string; city: string }> = [];
  if (ctx.isSuperAdmin) {
    const { data: allRests } = await supabase!
      .from("restaurants")
      .select("id, slug, name, city")
      .order("name", { ascending: true });
    availableRestaurants = allRests ?? [];
  } else {
    availableRestaurants = ctx.staffAssignments
      .filter((a) => a.is_active && a.restaurant)
      .map((a) => ({
        id: a.restaurant!.id,
        slug: a.restaurant!.slug,
        name: a.restaurant!.name,
        city: a.restaurant!.city,
      }));
  }

  const requestedSlug = params.restaurant?.trim().toLowerCase();
  const matchedRequested = requestedSlug
    ? availableRestaurants.find((r) => r.slug === requestedSlug)
    : undefined;

  // Reject cross-tenant ?restaurant= query attempts strictly on the server
  const selectedRestaurant = matchedRequested ?? availableRestaurants[0];
  const restaurantId = selectedRestaurant?.id ?? ctx.primaryRestaurantId;

  const { data: restMeta } = await supabase!
    .from("restaurants")
    .select("id, name, status, is_active, suspended_reason")
    .eq("id", restaurantId)
    .maybeSingle();

  const restaurantStatus = (restMeta?.status ??
    (restMeta?.is_active === false ? "suspended" : "active")) as
    | "active"
    | "onboarding"
    | "suspended";

  const [catRes, itemRes, promoRes, couponRes, bannerRes, settingsRes, ordersRes, reservationsRes] =
    await Promise.all([
      supabase!
        .from("menu_categories")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("sort_order", { ascending: true }),
      supabase!
        .from("menu_items")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("sort_order", { ascending: true }),
      supabase!
        .from("promotions")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false }),
      supabase!
        .from("coupons")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false }),
      supabase!
        .from("homepage_banners")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("sort_order", { ascending: true }),
      supabase!
        .from("restaurant_settings")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .maybeSingle(),
      supabase!
        .from("orders")
        .select("*, order_items(*)")
        .eq("restaurant_id", restaurantId)
        .order("created_at", { ascending: false })
        .limit(200),
      supabase!
        .from("table_reservations")
        .select("*")
        .eq("restaurant_id", restaurantId)
        .order("reservation_date", { ascending: true })
        .order("time_slot", { ascending: true })
        .limit(200),
    ]);

  const initialOrders = (ordersRes.data ?? []) as OrderRecord[];
  const initialOrderStats: OrderReportStats = initialOrders.reduce<OrderReportStats>(
    (acc, order) => {
      acc.totalOrders += 1;
      if (order.status === "pending") acc.pendingOrders += 1;
      else if (
        order.status === "confirmed" ||
        order.status === "preparing" ||
        order.status === "ready"
      ) {
        acc.activeOrders += 1;
      } else if (order.status === "completed") acc.completedOrders += 1;
      else if (order.status === "cancelled") acc.cancelledOrders += 1;

      if (order.payment_status === "paid") {
        acc.collectedRevenueInr +=
          order.paid_amount_inr > 0 ? order.paid_amount_inr : order.total_inr;
      }
      return acc;
    },
    {
      totalOrders: 0,
      pendingOrders: 0,
      activeOrders: 0,
      completedOrders: 0,
      cancelledOrders: 0,
      collectedRevenueInr: 0,
    }
  );

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50 lg:py-16">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Staff Workspace"
            title="Admin Dashboard"
            tone="dark"
            description="Manage published menu items, festival offers, coupon codes, homepage banners, and restaurant settings."
          />
        </Container>
      </section>

      <Container className="pt-10">
        <AdminDashboardClient
          restaurantId={restaurantId}
          restaurantName={restMeta?.name ?? selectedRestaurant?.name ?? "Restaurant"}
          restaurantStatus={restaurantStatus}
          suspendedReason={restMeta?.suspended_reason ?? ""}
          availableRestaurants={availableRestaurants}
          role={ctx.effectiveRole}
          roleLabel={formatRoleLabel(ctx.effectiveRole)}
          userEmail={ctx.email}
          categories={(catRes.data ?? []) as DbMenuCategory[]}
          menuItems={(itemRes.data ?? []) as DbMenuItem[]}
          promotions={(promoRes.data ?? []) as PromotionRecord[]}
          coupons={(couponRes.data ?? []) as CouponRecord[]}
          banners={(bannerRes.data ?? []) as BannerRecord[]}
          settings={(settingsRes.data ?? null) as RestaurantSettingsRecord | null}
          orders={initialOrders}
          orderStats={initialOrderStats}
          reservations={(reservationsRes.data ?? []) as TableReservationRecord[]}
        />
      </Container>
    </div>
  );
}
