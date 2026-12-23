import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminRequest } from "@/lib/admin-helpers";
import type { OrderRecord, OrderReportStats } from "@/types/database";

const VALID_STATUSES = new Set([
  "pending",
  "confirmed",
  "preparing",
  "ready",
  "completed",
  "cancelled",
]);

function computeOrderStats(orders: OrderRecord[]): OrderReportStats {
  let pendingOrders = 0;
  let activeOrders = 0;
  let completedOrders = 0;
  let cancelledOrders = 0;
  let collectedRevenueInr = 0;

  for (const order of orders) {
    if (order.status === "pending") pendingOrders += 1;
    else if (
      order.status === "confirmed" ||
      order.status === "preparing" ||
      order.status === "ready"
    ) {
      activeOrders += 1;
    } else if (order.status === "completed") {
      completedOrders += 1;
    } else if (order.status === "cancelled") {
      cancelledOrders += 1;
    }

    // Never treat unpaid/pending orders as collected revenue
    if (order.payment_status === "paid") {
      collectedRevenueInr +=
        order.paid_amount_inr > 0 ? order.paid_amount_inr : order.total_inr;
    }
  }

  return {
    totalOrders: orders.length,
    pendingOrders,
    activeOrders,
    completedOrders,
    cancelledOrders,
    collectedRevenueInr,
  };
}

/**
 * GET /api/admin/orders
 * Lists tenant-scoped orders and computes revenue/order statistics.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const restaurantId = searchParams.get("restaurantId");
  const statusFilter = searchParams.get("status");

  const auth = await authorizeAdminRequest(restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
    "kitchen_staff",
  ]);
  if (!auth.ok) return auth.response;

  const { data: allOrders, error } = await auth.supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("restaurant_id", auth.restaurantId)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  const typedOrders = (allOrders ?? []) as OrderRecord[];
  const stats = computeOrderStats(typedOrders);

  const filtered =
    statusFilter && VALID_STATUSES.has(statusFilter)
      ? typedOrders.filter((order) => order.status === statusFilter)
      : typedOrders;

  return NextResponse.json({ orders: filtered, stats });
}
