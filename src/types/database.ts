import type { AvailabilityStatus, DietaryType } from "./restaurant";

export type AppRole =
  | "platform_super_admin"
  | "restaurant_admin"
  | "restaurant_manager"
  | "kitchen_staff"
  | "customer";

export type DiscountType = "percentage" | "fixed";

export type RestaurantStatus = "active" | "onboarding" | "suspended";

export interface RestaurantRecord {
  id: string;
  slug: string;
  name: string;
  city: string;
  state: string;
  country: string;
  is_active: boolean;
  status?: RestaurantStatus;
  subdomain?: string | null;
  primary_domain?: string | null;
  contact_email?: string;
  contact_phone?: string;
  plan_tier?: string;
  suspended_reason?: string;
  created_at?: string;
  updated_at?: string;
}

export interface RestaurantDomainRecord {
  id: string;
  restaurant_id: string;
  hostname: string;
  is_primary: boolean;
  is_verified: boolean;
}

export interface PlatformSettingsRecord {
  key: string;
  platform_name: string;
  base_domain: string;
  support_email: string;
  default_plan_tier: string;
  allow_new_restaurant_onboarding: boolean;
  maintenance_mode: boolean;
  announcement_text: string;
  updated_at?: string;
}

export interface AdminAuditLogRecord {
  id: string;
  actor_user_id: string | null;
  actor_email: string;
  actor_role: string;
  restaurant_id: string | null;
  action: string;
  entity_type: string;
  entity_id: string;
  summary: string;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface SuperAdminRestaurantSummary extends RestaurantRecord {
  status: RestaurantStatus;
  menu_item_count: number;
  staff_count: number;
}

export interface SuperAdminPlatformStats {
  totalRestaurants: number;
  activeRestaurants: number;
  onboardingRestaurants: number;
  suspendedRestaurants: number;
  totalMenuItems: number;
  totalStaffAssignments: number;
  totalProfiles: number;
}

export interface OrderItemRecord {
  id: string;
  restaurant_id: string;
  order_id: string;
  menu_item_id: string | null;
  item_name_snapshot: string;
  unit_price_inr_snapshot: number;
  quantity: number;
  line_total_inr: number;
  created_at: string;
}

export interface OrderRecord {
  id: string;
  restaurant_id: string;
  order_ref: string;
  customer_user_id: string | null;
  customer_name: string;
  customer_mobile: string;
  fulfillment: "delivery" | "takeaway";
  delivery_address: string;
  instructions: string;
  coupon_code: string;
  subtotal_inr: number;
  discount_inr: number;
  delivery_fee_inr: number;
  total_inr: number;
  status: "pending" | "confirmed" | "preparing" | "ready" | "completed" | "cancelled";
  payment_status: "unpaid" | "pending" | "paid" | "failed" | "refunded";
  paid_amount_inr: number;
  payment_method?: string;
  payment_gateway_order_id?: string | null;
  payment_transaction_id?: string | null;
  payment_failed_reason?: string;
  payment_verified_at?: string | null;
  status_reason: string;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  order_items?: OrderItemRecord[];
}

export interface OrderPaymentRecord {
  id: string;
  restaurant_id: string;
  order_id: string;
  gateway: string;
  gateway_order_id: string;
  gateway_payment_id: string | null;
  method: string;
  amount_paise: number;
  currency: string;
  status: "created" | "attempted" | "paid" | "failed" | "refunded";
  failure_reason: string;
  verified_at: string | null;
  created_at: string;
}

export interface OrderReportStats {
  totalOrders: number;
  pendingOrders: number;
  activeOrders: number;
  completedOrders: number;
  cancelledOrders: number;
  collectedRevenueInr: number;
}

export interface ProfileRecord {
  id: string;
  email: string;
  full_name: string;
  phone: string;
  default_address: string;
  is_super_admin: boolean;
  created_at: string;
  updated_at: string;
}

export interface StaffAssignment {
  id: string;
  restaurant_id: string;
  user_id: string;
  role: "restaurant_admin" | "restaurant_manager" | "kitchen_staff";
  is_active: boolean;
  restaurant?: Pick<RestaurantRecord, "id" | "slug" | "name" | "city">;
}

export interface DbMenuCategory {
  id: string;
  restaurant_id: string;
  slug: string;
  name: string;
  description: string;
  sort_order: number;
  is_active: boolean;
}

export interface DbMenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  slug: string;
  name: string;
  description: string;
  long_description: string;
  price_inr: number;
  dietary: DietaryType;
  availability: AvailabilityStatus;
  spice_level: 1 | 2 | 3 | null;
  portion_size: string;
  highlights: string[];
  serving_note: string;
  image_url: string;
  is_popular: boolean;
  is_signature: boolean;
  is_published: boolean;
  is_active: boolean;
  sort_order: number;
  category?: Pick<DbMenuCategory, "id" | "name" | "slug">;
}

export interface PromotionRecord {
  id: string;
  restaurant_id: string;
  title: string;
  description: string;
  badge_label: string;
  discount_type: DiscountType;
  discount_value: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
}

export interface CouponRecord {
  id: string;
  restaurant_id: string;
  code: string;
  description: string;
  discount_type: DiscountType;
  discount_value: number;
  min_order_inr: number;
  max_discount_inr: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
}

export interface BannerRecord {
  id: string;
  restaurant_id: string;
  title: string;
  subtitle: string;
  cta_label: string;
  cta_href: string;
  image_url: string;
  starts_at: string | null;
  ends_at: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface OpeningHourEntry {
  days: string;
  hours: string;
}

export interface RestaurantSettingsRecord {
  id: string;
  restaurant_id: string;
  display_name: string;
  tagline: string;
  phone: string;
  email: string;
  address_line_1: string;
  address_line_2: string;
  opening_hours_json: OpeningHourEntry[];
  delivery_enabled: boolean;
  takeaway_enabled: boolean;
  delivery_fee_inr: number;
  announcement_text: string;
  announcement_active: boolean;
  homepage_intro_title: string;
  homepage_intro_body: string;
  reservations_enabled?: boolean;
  reservation_open_time?: string;
  reservation_close_time?: string;
  reservation_slot_minutes?: number;
  reservation_max_guests_per_slot?: number;
  reservation_max_party_size?: number;
  reservation_advance_days?: number;
  zomato_url?: string;
  swiggy_url?: string;
  instagram_url?: string;
  facebook_url?: string;
  cod_enabled?: boolean;
  min_order_inr?: number;
  estimated_prep_minutes?: number;
  delivery_areas_note?: string;
}

export interface TableReservationRecord {
  id: string;
  restaurant_id: string;
  customer_user_id: string | null;
  reservation_ref: string | null;
  guest_name: string;
  guest_phone: string;
  guest_email: string;
  reservation_date: string;
  time_slot: string;
  party_size: number;
  seating_preference: string;
  notes: string;
  status: "pending" | "confirmed" | "rejected" | "cancelled" | "completed" | "seated";
  status_reason: string;
  confirmed_at: string | null;
  rejected_at: string | null;
  cancelled_at: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthorizedUserContext {
  userId: string;
  email: string;
  profile: ProfileRecord;
  effectiveRole: AppRole;
  isSuperAdmin: boolean;
  staffAssignments: StaffAssignment[];
  primaryRestaurantId: string | null;
}
