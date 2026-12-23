import { MENU_CATEGORIES, SAMPLE_MENU_ITEMS } from "@/data/menu";
import { RESTAURANT_INFO } from "@/data/restaurant";
import { createSupabaseServerClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/env";
import { resolveCurrentTenant } from "./tenant";
import type { DishCategory, MenuItem } from "@/types/restaurant";
import type {
  BannerRecord,
  PromotionRecord,
  RestaurantSettingsRecord,
} from "@/types/database";

export interface StorefrontMenuPayload {
  source: "supabase" | "demo";
  restaurantName?: string;
  isSuspended?: boolean;
  categories: DishCategory[];
  items: MenuItem[];
  errorMessage?: string;
}

export interface StorefrontInfoPayload {
  source: "supabase" | "demo";
  settings: {
    displayName: string;
    tagline: string;
    phone: string;
    email: string;
    addressLines: string[];
    hours: Array<{ days: string; hours: string }>;
    deliveryEnabled: boolean;
    takeawayEnabled: boolean;
    deliveryFeeInr: number;
    codEnabled: boolean;
    minOrderInr: number;
    estimatedPrepMinutes: number;
    deliveryAreasNote: string;
    zomatoUrl: string;
    swiggyUrl: string;
    instagramUrl: string;
    facebookUrl: string;
    announcementText: string;
    announcementActive: boolean;
  };
  banners: BannerRecord[];
  promotions: PromotionRecord[];
}

const FALLBACK_SETTINGS: StorefrontInfoPayload["settings"] = {
  displayName: RESTAURANT_INFO.name,
  tagline: RESTAURANT_INFO.tagline,
  phone: RESTAURANT_INFO.phoneDisplay,
  email: RESTAURANT_INFO.emailDisplay,
  addressLines: RESTAURANT_INFO.addressLines,
  hours: RESTAURANT_INFO.hours,
  deliveryEnabled: true,
  takeawayEnabled: true,
  deliveryFeeInr: 40,
  codEnabled: true,
  minOrderInr: 0,
  estimatedPrepMinutes: 30,
  deliveryAreasNote: "",
  zomatoUrl: "",
  swiggyUrl: "",
  instagramUrl: "",
  facebookUrl: "",
  announcementText: "",
  announcementActive: false,
};

/**
 * Fetches published & active menu data from Supabase when configured.
 * Falls back cleanly to Phase 2 demonstration menu data when credentials
 * are not configured yet (so existing pages never break).
 */
export async function getStorefrontMenu(): Promise<StorefrontMenuPayload> {
  if (!isSupabaseConfigured()) {
    return {
      source: "demo",
      categories: MENU_CATEGORIES,
      items: SAMPLE_MENU_ITEMS,
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return {
        source: "demo",
        categories: MENU_CATEGORIES,
        items: SAMPLE_MENU_ITEMS,
      };
    }

    const tenant = await resolveCurrentTenant();
    const restaurant = tenant.restaurant;

    if (!restaurant) {
      return {
        source: "demo",
        categories: MENU_CATEGORIES,
        items: SAMPLE_MENU_ITEMS,
        errorMessage:
          "Restaurant record not found in Supabase yet. Run supabase/seed.sql to load initial menu data.",
      };
    }

    if (tenant.isSuspended) {
      return {
        source: "supabase",
        restaurantName: restaurant.name,
        isSuspended: true,
        categories: [],
        items: [],
        errorMessage: `${restaurant.name} is currently suspended by the platform administrator.`,
      };
    }

    const { data: categoryRows, error: catError } = await supabase
      .from("menu_categories")
      .select("id, name, slug, sort_order")
      .eq("restaurant_id", restaurant.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (catError) throw catError;

    const { data: itemRows, error: itemError } = await supabase
      .from("menu_items")
      .select(
        "id, slug, name, description, long_description, price_inr, dietary, availability, spice_level, portion_size, highlights, serving_note, image_url, is_popular, is_signature, sort_order, category_id"
      )
      .eq("restaurant_id", restaurant.id)
      .eq("is_published", true)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (itemError) throw itemError;

    const categoryNameById = new Map<string, string>(
      (categoryRows ?? []).map((c) => [c.id, c.name])
    );

    const mappedItems: MenuItem[] = [];
    for (const row of itemRows ?? []) {
      const categoryName = categoryNameById.get(row.category_id);
      if (!categoryName) continue;
      mappedItems.push({
        id: row.slug,
        name: row.name,
        category: categoryName as DishCategory,
        description: row.description,
        longDescription: row.long_description || undefined,
        priceInr: Number(row.price_inr),
        dietary: row.dietary,
        availability: row.availability,
        spiceLevel: (row.spice_level ?? undefined) as 1 | 2 | 3 | undefined,
        portionSize: row.portion_size || undefined,
        highlights: Array.isArray(row.highlights) ? row.highlights : [],
        servingNote: row.serving_note || undefined,
        isPopular: Boolean(row.is_popular),
        isSignature: Boolean(row.is_signature),
        image: row.image_url || "",
      });
    }

    const activeCategories = (categoryRows ?? []).map(
      (row) => row.name as DishCategory
    );

    return {
      source: "supabase",
      categories: activeCategories.length > 0 ? activeCategories : MENU_CATEGORIES,
      items: mappedItems,
    };
  } catch {
    return {
      source: "demo",
      categories: MENU_CATEGORIES,
      items: SAMPLE_MENU_ITEMS,
      errorMessage:
        "Unable to reach Supabase right now. Showing demonstration fallback menu.",
    };
  }
}

/**
 * Fetches live restaurant settings, active promotional banners, and offers.
 * Returns demo defaults safely when Supabase is not configured yet.
 */
export async function getStorefrontInfo(): Promise<StorefrontInfoPayload> {
  if (!isSupabaseConfigured()) {
    return {
      source: "demo",
      settings: FALLBACK_SETTINGS,
      banners: [],
      promotions: [],
    };
  }

  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return {
        source: "demo",
        settings: FALLBACK_SETTINGS,
        banners: [],
        promotions: [],
      };
    }

    const tenant = await resolveCurrentTenant();
    const restaurant = tenant.restaurant;

    if (!restaurant || tenant.isSuspended) {
      return {
        source: "demo",
        settings: FALLBACK_SETTINGS,
        banners: [],
        promotions: [],
      };
    }

    const [settingsRes, bannersRes, promosRes] = await Promise.all([
      supabase
        .from("restaurant_settings")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .maybeSingle(),
      supabase
        .from("homepage_banners")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("promotions")
        .select("*")
        .eq("restaurant_id", restaurant.id)
        .eq("is_active", true),
    ]);

    const s = settingsRes.data as RestaurantSettingsRecord | null;
    const now = Date.now();

    const activeBanners = ((bannersRes.data ?? []) as BannerRecord[]).filter(
      (b) =>
        (!b.starts_at || new Date(b.starts_at).getTime() <= now) &&
        (!b.ends_at || new Date(b.ends_at).getTime() >= now)
    );

    const activePromos = ((promosRes.data ?? []) as PromotionRecord[]).filter(
      (p) =>
        (!p.starts_at || new Date(p.starts_at).getTime() <= now) &&
        (!p.ends_at || new Date(p.ends_at).getTime() >= now)
    );

    return {
      source: "supabase",
      settings: s
        ? {
            displayName: s.display_name || RESTAURANT_INFO.name,
            tagline: s.tagline || RESTAURANT_INFO.tagline,
            phone: s.phone || RESTAURANT_INFO.phoneDisplay,
            email: s.email || RESTAURANT_INFO.emailDisplay,
            addressLines: [s.address_line_1, s.address_line_2].filter(Boolean),
            hours:
              Array.isArray(s.opening_hours_json) && s.opening_hours_json.length > 0
                ? s.opening_hours_json
                : RESTAURANT_INFO.hours,
            deliveryEnabled: s.delivery_enabled,
            takeawayEnabled: s.takeaway_enabled,
            deliveryFeeInr: s.delivery_fee_inr,
            codEnabled: s.cod_enabled ?? true,
            minOrderInr: Number(s.min_order_inr ?? 0),
            estimatedPrepMinutes: Number(s.estimated_prep_minutes ?? 30),
            deliveryAreasNote: s.delivery_areas_note ?? "",
            zomatoUrl: s.zomato_url ?? "",
            swiggyUrl: s.swiggy_url ?? "",
            instagramUrl: s.instagram_url ?? "",
            facebookUrl: s.facebook_url ?? "",
            announcementText: s.announcement_text,
            announcementActive: s.announcement_active,
          }
        : FALLBACK_SETTINGS,
      banners: activeBanners,
      promotions: activePromos,
    };
  } catch {
    return {
      source: "demo",
      settings: FALLBACK_SETTINGS,
      banners: [],
      promotions: [],
    };
  }
}
