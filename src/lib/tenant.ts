import { cache } from "react";
import { headers } from "next/headers";
import { createSupabaseServerClient } from "./supabase/server";
import { getDefaultRestaurantSlug, isSupabaseConfigured } from "./supabase/env";
import type { RestaurantRecord, RestaurantStatus } from "@/types/database";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "app",
  "admin",
  "super-admin",
  "api",
  "mail",
  "localhost",
]);

export function getPlatformBaseDomain(): string {
  return (
    process.env.NEXT_PUBLIC_PLATFORM_BASE_DOMAIN?.trim().toLowerCase() ||
    "restaurantpro.in"
  );
}

/**
 * Strips port and normalizes a raw HTTP Host header to lowercase hostname.
 */
export function normalizeHostname(rawHost: string | null | undefined): string {
  if (!rawHost) return "";
  return rawHost.split(",")[0].trim().split(":")[0].toLowerCase();
}

/**
 * Extracts a tenant subdomain from a hostname matching the configured SaaS base domain.
 * Example: "pista-house.restaurantpro.in" -> "pista-house"
 * Returns null for localhost, apex domain, or reserved platform subdomains.
 */
export function extractSubdomain(
  hostname: string,
  baseDomain = getPlatformBaseDomain()
): string | null {
  const host = normalizeHostname(hostname);
  if (!host || host === "localhost" || host === "127.0.0.1") {
    return null;
  }

  const suffix = `.${baseDomain}`;
  if (!host.endsWith(suffix)) {
    return null;
  }

  const sub = host.slice(0, -suffix.length);
  if (!sub || sub.includes(".") || RESERVED_SUBDOMAINS.has(sub)) {
    return null;
  }

  return /^[a-z0-9-]+$/.test(sub) ? sub : null;
}

export interface ResolvedTenantResult {
  matchedBy: "domain" | "subdomain" | "default_slug" | "none";
  hostname: string;
  subdomain: string | null;
  restaurant: (RestaurantRecord & { status: RestaurantStatus }) | null;
  isSuspended: boolean;
}

/**
 * Server-side multi-restaurant tenant resolver based on incoming Host header.
 * Resolution priority:
 *   1. Exact verified custom domain / hostname in restaurant_domains
 *   2. Exact primary_domain on restaurants
 *   3. Subdomain match against <base_domain> (e.g. pista-house.restaurantpro.in)
 *   4. Default restaurant slug fallback (for localhost development without DNS)
 */
export const resolveCurrentTenant = cache(
  async (): Promise<ResolvedTenantResult> => {
  const headerStore = await headers();
  const hostname = normalizeHostname(
    headerStore.get("x-tenant-host") ||
      headerStore.get("x-forwarded-host") ||
      headerStore.get("host")
  );
  const subdomain = extractSubdomain(hostname);

  if (!isSupabaseConfigured()) {
    return {
      matchedBy: "none",
      hostname,
      subdomain,
      restaurant: null,
      isSuspended: false,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      matchedBy: "none",
      hostname,
      subdomain,
      restaurant: null,
      isSuspended: false,
    };
  }

  // 1. Exact verified hostname lookup in restaurant_domains
  if (hostname && hostname !== "localhost" && hostname !== "127.0.0.1") {
    const { data: domainRow } = await supabase
      .from("restaurant_domains")
      .select("restaurant_id")
      .eq("hostname", hostname)
      .eq("is_verified", true)
      .maybeSingle();

    if (domainRow?.restaurant_id) {
      const { data: rest } = await supabase
        .from("restaurants")
        .select("id, slug, name, city, state, country, is_active, status, subdomain, primary_domain")
        .eq("id", domainRow.restaurant_id)
        .maybeSingle();

      if (rest) {
        const status = (rest.status ?? (rest.is_active ? "active" : "suspended")) as RestaurantStatus;
        return {
          matchedBy: "domain",
          hostname,
          subdomain,
          restaurant: { ...rest, status },
          isSuspended: status === "suspended",
        };
      }
    }

    // 2. primary_domain column lookup
    const { data: primaryRest } = await supabase
      .from("restaurants")
      .select("id, slug, name, city, state, country, is_active, status, subdomain, primary_domain")
      .eq("primary_domain", hostname)
      .maybeSingle();

    if (primaryRest) {
      const status = (primaryRest.status ?? (primaryRest.is_active ? "active" : "suspended")) as RestaurantStatus;
      return {
        matchedBy: "domain",
        hostname,
        subdomain,
        restaurant: { ...primaryRest, status },
        isSuspended: status === "suspended",
      };
    }
  }

  // 3. Subdomain lookup (<subdomain>.<base_domain>)
  if (subdomain) {
    const { data: subRest } = await supabase
      .from("restaurants")
      .select("id, slug, name, city, state, country, is_active, status, subdomain, primary_domain")
      .eq("subdomain", subdomain)
      .maybeSingle();

    if (subRest) {
      const status = (subRest.status ?? (subRest.is_active ? "active" : "suspended")) as RestaurantStatus;
      return {
        matchedBy: "subdomain",
        hostname,
        subdomain,
        restaurant: { ...subRest, status },
        isSuspended: status === "suspended",
      };
    }
  }

  // 4. Default restaurant slug fallback (for local development / primary preview URL)
  const { data: defaultRest } = await supabase
    .from("restaurants")
    .select("id, slug, name, city, state, country, is_active, status, subdomain, primary_domain")
    .eq("slug", getDefaultRestaurantSlug())
    .maybeSingle();

  if (defaultRest) {
    const status = (defaultRest.status ?? (defaultRest.is_active ? "active" : "suspended")) as RestaurantStatus;
    return {
      matchedBy: "default_slug",
      hostname,
      subdomain,
      restaurant: { ...defaultRest, status },
      isSuspended: status === "suspended",
    };
  }

  return {
    matchedBy: "none",
    hostname,
    subdomain,
    restaurant: null,
    isSuspended: false,
  };
});
