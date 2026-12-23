"use client";

import { useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  Tag,
  Settings,
  ShieldCheck,
  Crown,
  PauseCircle,
  ClipboardList,
  CalendarDays,
  BarChart3,
} from "lucide-react";
import type {
  AppRole,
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
import { LogoutButton } from "@/components/auth/LogoutButton";
import { AdminMenuManager } from "./AdminMenuManager";
import { AdminPromotionsManager } from "./AdminPromotionsManager";
import { AdminSettingsManager } from "./AdminSettingsManager";
import { AdminOrdersManager } from "./AdminOrdersManager";
import { AdminReservationsManager } from "./AdminReservationsManager";
import { AdminReportsCustomers } from "./AdminReportsCustomers";
import { cn } from "@/lib/utils";

type AdminTab =
  | "orders"
  | "reservations"
  | "menu"
  | "promotions"
  | "reports"
  | "settings";

interface AdminDashboardClientProps {
  restaurantId: string;
  restaurantName: string;
  restaurantStatus: "active" | "onboarding" | "suspended";
  suspendedReason?: string;
  availableRestaurants: Array<{ id: string; slug: string; name: string; city: string }>;
  role: AppRole;
  roleLabel: string;
  userEmail: string;
  categories: DbMenuCategory[];
  menuItems: DbMenuItem[];
  promotions: PromotionRecord[];
  coupons: CouponRecord[];
  banners: BannerRecord[];
  settings: RestaurantSettingsRecord | null;
  orders: OrderRecord[];
  orderStats: OrderReportStats;
  reservations: TableReservationRecord[];
}

export function AdminDashboardClient({
  restaurantId,
  restaurantName,
  restaurantStatus,
  suspendedReason,
  availableRestaurants,
  role,
  roleLabel,
  userEmail,
  categories,
  menuItems,
  promotions,
  coupons,
  banners,
  settings,
  orders,
  orderStats,
  reservations,
}: AdminDashboardClientProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>("orders");

  const canFullMenuEdit =
    role === "platform_super_admin" ||
    role === "restaurant_admin" ||
    role === "restaurant_manager";
  const canDeleteMenu =
    role === "platform_super_admin" || role === "restaurant_admin";
  const canManageOffers = canFullMenuEdit;
  const canEditSettings =
    role === "platform_super_admin" || role === "restaurant_admin";

  const pendingReservations = reservations.filter((r) => r.status === "pending").length;

  const tabs: Array<{ id: AdminTab; label: string; icon: typeof UtensilsCrossed; visible: boolean }> = [
    { id: "orders", label: `Orders (${orderStats.pendingOrders} pending)`, icon: ClipboardList, visible: true },
    { id: "reservations", label: `Reservations (${pendingReservations} pending)`, icon: CalendarDays, visible: canManageOffers },
    { id: "menu", label: "Menu Management", icon: UtensilsCrossed, visible: true },
    { id: "promotions", label: "Offers, Coupons & Banners", icon: Tag, visible: canManageOffers },
    { id: "reports", label: "Reports & Customers", icon: BarChart3, visible: canManageOffers },
    { id: "settings", label: "Restaurant Settings", icon: Settings, visible: canFullMenuEdit },
  ];

  return (
    <div className="space-y-8">
      {/* Staff header bar */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gold-400/40 bg-cream-50 p-5 lg:flex-row lg:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-maroon-900">
              {restaurantName} · <span className="font-normal text-ink-muted">{userEmail}</span>
            </p>
            <p className="text-xs font-medium uppercase tracking-[0.14em] text-gold-600">
              Role: {roleLabel}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {availableRestaurants.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {availableRestaurants.map((rest) => (
                <Link
                  key={rest.id}
                  href={`/admin?restaurant=${encodeURIComponent(rest.slug)}`}
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                    rest.id === restaurantId
                      ? "border-maroon-900 bg-maroon-900 text-cream-50"
                      : "border-cream-300 bg-cream-100 text-maroon-900 hover:border-gold-400"
                  )}
                >
                  {rest.name}
                </Link>
              ))}
            </div>
          )}
          {role === "platform_super_admin" && (
            <Link
              href="/super-admin"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold-400 px-4 py-2 text-xs font-semibold uppercase tracking-[0.13em] text-maroon-950 hover:bg-gold-300"
            >
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              Super Admin
            </Link>
          )}
          <LogoutButton />
        </div>
      </div>

      {restaurantStatus === "suspended" && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-maroon-600/40 bg-maroon-100 px-5 py-4 text-sm text-maroon-900"
        >
          <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-maroon-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">This restaurant account is currently suspended.</p>
            <p className="mt-0.5 text-xs text-maroon-800">
              Its public storefront and menu are hidden from customers until reactivated by a Platform Super Admin.
              {suspendedReason ? ` Reason: ${suspendedReason}` : ""}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Admin workspace sections"
        className="flex flex-wrap gap-2 border-b border-cream-300 pb-4"
      >
        {tabs
          .filter((tab) => tab.visible)
          .map((tab) => {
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

      {activeTab === "orders" && (
        <AdminOrdersManager
          restaurantId={restaurantId}
          role={role}
          initialOrders={orders}
          initialStats={orderStats}
        />
      )}

      {activeTab === "reservations" && canManageOffers && (
        <AdminReservationsManager
          restaurantId={restaurantId}
          role={role}
          initialReservations={reservations}
        />
      )}

      {activeTab === "menu" && (
        <AdminMenuManager
          restaurantId={restaurantId}
          categories={categories}
          initialItems={menuItems}
          canFullEdit={canFullMenuEdit}
          canDelete={canDeleteMenu}
        />
      )}

      {activeTab === "promotions" && canManageOffers && (
        <AdminPromotionsManager
          restaurantId={restaurantId}
          initialPromotions={promotions}
          initialCoupons={coupons}
          initialBanners={banners}
          canEdit={canManageOffers}
        />
      )}

      {activeTab === "reports" && canManageOffers && (
        <AdminReportsCustomers orders={orders} />
      )}

      {activeTab === "settings" && canFullMenuEdit && (
        <AdminSettingsManager
          restaurantId={restaurantId}
          initialSettings={settings}
          canEditSettings={canEditSettings}
        />
      )}
    </div>
  );
}
