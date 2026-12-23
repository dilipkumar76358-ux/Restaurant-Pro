import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminRequest } from "@/lib/admin-helpers";

/**
 * GET /api/admin/reservations
 * Lists tenant-scoped reservations with optional date, status, and search filters.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const restaurantId = searchParams.get("restaurantId");
  const dateFilter = searchParams.get("date")?.trim();
  const statusFilter = searchParams.get("status")?.trim();
  const searchQuery = searchParams.get("q")?.trim().toLowerCase();

  const auth = await authorizeAdminRequest(restaurantId, [
    "restaurant_admin",
    "restaurant_manager",
  ]);
  if (!auth.ok) return auth.response;

  let query = auth.supabase
    .from("table_reservations")
    .select("*")
    .eq("restaurant_id", auth.restaurantId)
    .order("reservation_date", { ascending: true })
    .order("time_slot", { ascending: true })
    .limit(200);

  if (dateFilter && /^\d{4}-\d{2}-\d{2}$/.test(dateFilter)) {
    query = query.eq("reservation_date", dateFilter);
  }

  if (statusFilter && statusFilter !== "all") {
    query = query.eq("status", statusFilter);
  }

  const { data, error } = await query;
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  let reservations = data ?? [];
  if (searchQuery) {
    reservations = reservations.filter((r) => {
      const hay = [
        r.reservation_ref ?? "",
        r.guest_name ?? "",
        r.guest_phone ?? "",
        r.guest_email ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(searchQuery);
    });
  }

  return NextResponse.json({ reservations });
}
