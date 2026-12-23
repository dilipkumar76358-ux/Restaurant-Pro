import { cache } from "react";
import { createSupabaseServerClient } from "./server";
import { getDefaultRestaurantSlug } from "./env";
import type {
  AppRole,
  AuthorizedUserContext,
  ProfileRecord,
  StaffAssignment,
} from "@/types/database";

const ROLE_PRIORITY: Record<AppRole, number> = {
  platform_super_admin: 5,
  restaurant_admin: 4,
  restaurant_manager: 3,
  kitchen_staff: 2,
  customer: 1,
};

/**
 * Resolves the authenticated user and authoritative role/restaurant assignments
 * strictly from Supabase PostgreSQL on the server.
 * Never trusts client-provided roles or raw_user_meta_data.
 */
export const getAuthorizedUserContext = cache(
  async (): Promise<AuthorizedUserContext | null> => {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) return null;

  const { data: profileData } = await supabase
    .from("profiles")
    .select("id, email, full_name, phone, default_address, is_super_admin, created_at, updated_at")
    .eq("id", user.id)
    .maybeSingle();

  const profile: ProfileRecord = profileData ?? {
    id: user.id,
    email: user.email ?? "",
    full_name: "",
    phone: "",
    default_address: "",
    is_super_admin: false,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const { data: staffData } = await supabase
    .from("restaurant_staff")
    .select(
      "id, restaurant_id, user_id, role, is_active, restaurant:restaurants(id, slug, name, city)"
    )
    .eq("user_id", user.id)
    .eq("is_active", true);

  const staffAssignments = (staffData ?? []).map((row) => ({
    ...row,
    restaurant: Array.isArray(row.restaurant) ? row.restaurant[0] : row.restaurant,
  })) as StaffAssignment[];

  let effectiveRole: AppRole = "customer";
  if (profile.is_super_admin) {
    effectiveRole = "platform_super_admin";
  } else {
    for (const assignment of staffAssignments) {
      if (ROLE_PRIORITY[assignment.role] > ROLE_PRIORITY[effectiveRole]) {
        effectiveRole = assignment.role;
      }
    }
  }

  let primaryRestaurantId = staffAssignments[0]?.restaurant_id ?? null;

  // For platform super admins with no explicit staff row, select the default restaurant
  if (!primaryRestaurantId && profile.is_super_admin) {
    const { data: defaultRest } = await supabase
      .from("restaurants")
      .select("id")
      .eq("slug", getDefaultRestaurantSlug())
      .maybeSingle();
    primaryRestaurantId = defaultRest?.id ?? null;
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    profile,
    effectiveRole,
    isSuperAdmin: profile.is_super_admin,
    staffAssignments,
    primaryRestaurantId,
  };
});

/**
 * Checks whether the current user is authorized for a specific restaurant
 * and role list on the server.
 */
export function hasRestaurantAccess(
  ctx: AuthorizedUserContext,
  restaurantId: string,
  allowedRoles: Array<"restaurant_admin" | "restaurant_manager" | "kitchen_staff">
): boolean {
  if (ctx.isSuperAdmin) return true;
  return ctx.staffAssignments.some(
    (row) =>
      row.is_active &&
      row.restaurant_id === restaurantId &&
      allowedRoles.includes(row.role)
  );
}

export function isAnyStaffRole(ctx: AuthorizedUserContext): boolean {
  return ctx.isSuperAdmin || ctx.staffAssignments.some((row) => row.is_active);
}

export function formatRoleLabel(role: AppRole): string {
  switch (role) {
    case "platform_super_admin":
      return "Platform Super Admin";
    case "restaurant_admin":
      return "Restaurant Admin";
    case "restaurant_manager":
      return "Restaurant Manager";
    case "kitchen_staff":
      return "Kitchen Staff";
    default:
      return "Customer";
  }
}
