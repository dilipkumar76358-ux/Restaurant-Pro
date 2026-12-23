import { SAMPLE_MENU_ITEMS } from "@/data/menu";
import type {
  CartLineItem,
  CartTotals,
  CheckoutFieldErrors,
  CheckoutFormValues,
  FulfillmentType,
  MenuItem,
  ResolvedCartItem,
} from "@/types/restaurant";

export const CART_STORAGE_KEY = "restaurantpro_cart_v1";
export const MAX_ITEM_QUANTITY = 20;
export const DEMO_DELIVERY_FEE_INR = 40;

const DEFAULT_MENU_BY_ID = new Map<string, MenuItem>(
  SAMPLE_MENU_ITEMS.map((item) => [item.id, item])
);

export function getCartStorageKey(tenantSlug?: string): string {
  const clean = tenantSlug?.trim().toLowerCase();
  return clean ? `${CART_STORAGE_KEY}:${clean}` : CART_STORAGE_KEY;
}

export function buildMenuLookup(catalog?: MenuItem[]): Map<string, MenuItem> {
  if (!catalog) return DEFAULT_MENU_BY_ID;
  return new Map<string, MenuItem>(catalog.map((item) => [item.id, item]));
}

export function getMenuItemById(
  itemId: string,
  catalog?: MenuItem[]
): MenuItem | undefined {
  return buildMenuLookup(catalog).get(itemId);
}

/**
 * Resolves minimal persisted { itemId, quantity } pairs against the
 * authoritative menu catalog so prices, names, and images are never
 * duplicated or stale inside localStorage.
 */
export function resolveCartItems(
  lines: CartLineItem[],
  catalog?: MenuItem[]
): ResolvedCartItem[] {
  const lookup = buildMenuLookup(catalog);
  const resolved: ResolvedCartItem[] = [];

  for (const line of lines) {
    if (!line || typeof line.itemId !== "string") continue;
    const item = lookup.get(line.itemId);
    if (!item || item.availability === "unavailable") continue;

    const rawQty = Number(line.quantity);
    if (!Number.isFinite(rawQty)) continue;
    const quantity = Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.floor(rawQty)));

    resolved.push({
      item,
      quantity,
      lineTotalInr: item.priceInr * quantity,
    });
  }

  return resolved;
}

export function calculateCartTotals(
  items: ResolvedCartItem[],
  fulfillment: FulfillmentType,
  deliveryFeeAmount = DEMO_DELIVERY_FEE_INR,
  discountInr = 0
): CartTotals & { discountInr: number } {
  const itemCount = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotalInr = items.reduce((sum, entry) => sum + entry.lineTotalInr, 0);
  const safeDiscount = Math.max(0, Math.min(Math.floor(discountInr), subtotalInr));
  const deliveryFeeInr =
    subtotalInr > 0 && fulfillment === "delivery"
      ? Math.max(0, Math.floor(deliveryFeeAmount))
      : 0;

  return {
    itemCount,
    subtotalInr,
    discountInr: safeDiscount,
    deliveryFeeInr,
    totalInr: Math.max(0, subtotalInr - safeDiscount + deliveryFeeInr),
  };
}

/**
 * Normalizes an Indian mobile number input by removing spaces, hyphens,
 * parentheses, and an optional leading +91 or 0 prefix.
 */
export function normalizeIndianMobile(raw: string): string {
  const stripped = raw.replace(/[\s\-()]/g, "");
  if (stripped.startsWith("+91")) return stripped.slice(3);
  if (stripped.startsWith("91") && stripped.length === 12) return stripped.slice(2);
  if (stripped.startsWith("0") && stripped.length === 11) return stripped.slice(1);
  return stripped;
}

export function validateCheckoutInput(
  values: CheckoutFormValues,
  fulfillment: FulfillmentType
): { valid: boolean; errors: CheckoutFieldErrors; normalizedMobile: string } {
  const errors: CheckoutFieldErrors = {};

  const name = values.customerName.trim();
  if (!name) {
    errors.customerName = "Please enter your full name.";
  } else if (name.length < 2) {
    errors.customerName = "Name must be at least 2 characters.";
  } else if (name.length > 80) {
    errors.customerName = "Name must be 80 characters or fewer.";
  }

  const normalizedMobile = normalizeIndianMobile(values.mobileNumber);
  if (!values.mobileNumber.trim()) {
    errors.mobileNumber = "Please enter your 10-digit mobile number.";
  } else if (!/^[6-9]\d{9}$/.test(normalizedMobile)) {
    errors.mobileNumber = "Enter a valid 10-digit Indian mobile number (starts with 6–9).";
  }

  const address = values.deliveryAddress.trim();
  if (fulfillment === "delivery") {
    if (!address) {
      errors.deliveryAddress = "Delivery address is required for delivery orders.";
    } else if (address.length < 10) {
      errors.deliveryAddress =
        "Please enter a complete address (at least 10 characters, including area/landmark).";
    } else if (address.length > 300) {
      errors.deliveryAddress = "Delivery address must be 300 characters or fewer.";
    }
  }

  if (values.instructions.trim().length > 250) {
    errors.instructions = "Order instructions must be 250 characters or fewer.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    normalizedMobile,
  };
}

/**
 * Authoritative validation helper reused on the server.
 * Ignores any client-supplied prices or totals and recomputes strictly from
 * the supplied authoritative menu catalog.
 */
export function validateServerCartLines(
  rawItems: unknown,
  catalog?: MenuItem[]
): {
  valid: boolean;
  items: ResolvedCartItem[];
  error?: string;
} {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      valid: false,
      items: [],
      error: "Your cart is empty. Add at least one item before checking out.",
    };
  }

  const lookup = buildMenuLookup(catalog);
  const seenIds = new Set<string>();
  const resolved: ResolvedCartItem[] = [];

  for (const entry of rawItems) {
    if (!entry || typeof entry !== "object") {
      return { valid: false, items: [], error: "Invalid cart item format." };
    }
    const { itemId, quantity } = entry as { itemId?: unknown; quantity?: unknown };
    if (typeof itemId !== "string" || !itemId.trim()) {
      return { valid: false, items: [], error: "Invalid menu item identifier." };
    }
    if (seenIds.has(itemId)) {
      return { valid: false, items: [], error: "Duplicate line item in request." };
    }
    seenIds.add(itemId);

    const menuItem = lookup.get(itemId);
    if (!menuItem) {
      return {
        valid: false,
        items: [],
        error: `Unknown or inactive menu item requested (${itemId}).`,
      };
    }
    if (menuItem.availability === "unavailable") {
      return {
        valid: false,
        items: [],
        error: `${menuItem.name} is currently marked unavailable and cannot be ordered.`,
      };
    }
    if (
      typeof quantity !== "number" ||
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      quantity > MAX_ITEM_QUANTITY
    ) {
      return {
        valid: false,
        items: [],
        error: `Quantity for ${menuItem.name} must be a whole number between 1 and ${MAX_ITEM_QUANTITY}.`,
      };
    }

    resolved.push({
      item: menuItem,
      quantity,
      lineTotalInr: menuItem.priceInr * quantity,
    });
  }

  return { valid: true, items: resolved };
}
