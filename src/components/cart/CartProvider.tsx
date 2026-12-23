"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import type {
  CartLineItem,
  CartTotals,
  FulfillmentType,
  MenuItem,
  ResolvedCartItem,
} from "@/types/restaurant";
import {
  DEMO_DELIVERY_FEE_INR,
  MAX_ITEM_QUANTITY,
  calculateCartTotals,
  getCartStorageKey,
  getMenuItemById,
  resolveCartItems,
} from "@/lib/cart";

interface StoredCartPayload {
  items: CartLineItem[];
  fulfillment: FulfillmentType;
}

interface CartProviderProps {
  children: ReactNode;
  tenantSlug?: string;
  menuItems?: MenuItem[];
  deliveryEnabled?: boolean;
  takeawayEnabled?: boolean;
  deliveryFeeInr?: number;
  isSupabaseLive?: boolean;
}

interface CartContextValue extends CartTotals {
  lines: CartLineItem[];
  items: ResolvedCartItem[];
  fulfillment: FulfillmentType;
  isHydrated: boolean;
  deliveryEnabled: boolean;
  takeawayEnabled: boolean;
  configuredDeliveryFeeInr: number;
  isSupabaseLive: boolean;
  tenantSlug?: string;
  addItem: (itemId: string, quantity?: number) => void;
  incrementItem: (itemId: string) => void;
  decrementItem: (itemId: string) => void;
  setQuantity: (itemId: string, quantity: number) => void;
  removeItem: (itemId: string) => void;
  setFulfillment: (fulfillment: FulfillmentType) => void;
  clearCart: () => void;
  getItemQuantity: (itemId: string) => number;
}

const CartContext = createContext<CartContextValue | null>(null);

function parseStoredCart(
  raw: string | null,
  catalog?: MenuItem[],
  defaultFulfillment: FulfillmentType = "delivery"
): StoredCartPayload {
  if (!raw) return { items: [], fulfillment: defaultFulfillment };
  try {
    const parsed = JSON.parse(raw) as Partial<StoredCartPayload>;
    const fulfillment: FulfillmentType =
      parsed.fulfillment === "takeaway"
        ? "takeaway"
        : parsed.fulfillment === "delivery"
          ? "delivery"
          : defaultFulfillment;
    const items = Array.isArray(parsed.items)
      ? parsed.items
          .filter(
            (entry): entry is CartLineItem =>
              Boolean(entry) &&
              typeof entry.itemId === "string" &&
              Number.isFinite(Number(entry.quantity)) &&
              Number(entry.quantity) >= 1
          )
          .map((entry) => ({
            itemId: entry.itemId,
            quantity: Math.min(
              MAX_ITEM_QUANTITY,
              Math.max(1, Math.floor(Number(entry.quantity)))
            ),
          }))
      : [];

    // Re-resolve immediately so unavailable/unknown IDs are pruned cleanly
    const cleanItems = resolveCartItems(items, catalog).map((resolved) => ({
      itemId: resolved.item.id,
      quantity: resolved.quantity,
    }));

    return { items: cleanItems, fulfillment };
  } catch {
    return { items: [], fulfillment: defaultFulfillment };
  }
}

export function CartProvider({
  children,
  tenantSlug,
  menuItems,
  deliveryEnabled = true,
  takeawayEnabled = true,
  deliveryFeeInr: configuredDeliveryFeeInr = DEMO_DELIVERY_FEE_INR,
  isSupabaseLive = false,
}: CartProviderProps) {
  const storageKey = useMemo(() => getCartStorageKey(tenantSlug), [tenantSlug]);
  const defaultFulfillment: FulfillmentType = deliveryEnabled ? "delivery" : "takeaway";

  const [lines, setLines] = useState<CartLineItem[]>([]);
  const [fulfillment, setFulfillmentState] = useState<FulfillmentType>(defaultFulfillment);
  const [isHydrated, setIsHydrated] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Hydrate safely from localStorage on client mount
  useEffect(() => {
    try {
      const initial = parseStoredCart(
        window.localStorage.getItem(storageKey),
        menuItems,
        defaultFulfillment
      );
      const safeFulfillment =
        initial.fulfillment === "delivery" && !deliveryEnabled && takeawayEnabled
          ? "takeaway"
          : initial.fulfillment === "takeaway" && !takeawayEnabled && deliveryEnabled
            ? "delivery"
            : initial.fulfillment;
      setLines(initial.items);
      setFulfillmentState(safeFulfillment);
    } catch {
      // Ignore storage errors (private browsing / quota)
    } finally {
      setIsHydrated(true);
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== storageKey) return;
      const updated = parseStoredCart(event.newValue, menuItems, defaultFulfillment);
      setLines(updated.items);
      setFulfillmentState(updated.fulfillment);
    };

    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("storage", handleStorage);
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, [storageKey, menuItems, defaultFulfillment, deliveryEnabled, takeawayEnabled]);

  // Persist changes to localStorage once hydrated
  useEffect(() => {
    if (!isHydrated) return;
    try {
      const payload: StoredCartPayload = { items: lines, fulfillment };
      window.localStorage.setItem(storageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage errors
    }
  }, [lines, fulfillment, isHydrated, storageKey]);

  const addItem = useCallback(
    (itemId: string, quantity = 1) => {
      const menuItem = getMenuItemById(itemId, menuItems);
      if (!menuItem || menuItem.availability === "unavailable") return;

      const safeDelta = Math.max(1, Math.floor(quantity));
      setLines((prev) => {
        const existing = prev.find((line) => line.itemId === itemId);
        if (existing) {
          const nextQty = Math.min(MAX_ITEM_QUANTITY, existing.quantity + safeDelta);
          return prev.map((line) =>
            line.itemId === itemId ? { ...line, quantity: nextQty } : line
          );
        }
        return [
          ...prev,
          { itemId, quantity: Math.min(MAX_ITEM_QUANTITY, safeDelta) },
        ];
      });
      showToast(`Added ${menuItem.name} to cart`);
    },
    [showToast, menuItems]
  );

  const incrementItem = useCallback(
    (itemId: string) => {
      const menuItem = getMenuItemById(itemId, menuItems);
      if (!menuItem || menuItem.availability === "unavailable") return;

      setLines((prev) => {
        const existing = prev.find((line) => line.itemId === itemId);
        if (!existing) return [...prev, { itemId, quantity: 1 }];
        if (existing.quantity >= MAX_ITEM_QUANTITY) return prev;
        return prev.map((line) =>
          line.itemId === itemId ? { ...line, quantity: line.quantity + 1 } : line
        );
      });
    },
    [menuItems]
  );

  const decrementItem = useCallback((itemId: string) => {
    setLines((prev) => {
      const existing = prev.find((line) => line.itemId === itemId);
      if (!existing) return prev;
      if (existing.quantity <= 1) {
        return prev.filter((line) => line.itemId !== itemId);
      }
      return prev.map((line) =>
        line.itemId === itemId ? { ...line, quantity: line.quantity - 1 } : line
      );
    });
  }, []);

  const setQuantity = useCallback(
    (itemId: string, quantity: number) => {
      const menuItem = getMenuItemById(itemId, menuItems);
      if (!menuItem || menuItem.availability === "unavailable") return;

      const clamped = Math.floor(quantity);
      setLines((prev) => {
        if (clamped <= 0) {
          return prev.filter((line) => line.itemId !== itemId);
        }
        const nextQty = Math.min(MAX_ITEM_QUANTITY, clamped);
        const exists = prev.some((line) => line.itemId === itemId);
        if (!exists) return [...prev, { itemId, quantity: nextQty }];
        return prev.map((line) =>
          line.itemId === itemId ? { ...line, quantity: nextQty } : line
        );
      });
    },
    [menuItems]
  );

  const removeItem = useCallback((itemId: string) => {
    setLines((prev) => prev.filter((line) => line.itemId !== itemId));
  }, []);

  const setFulfillment = useCallback(
    (next: FulfillmentType) => {
      if (next === "delivery" && !deliveryEnabled) return;
      if (next === "takeaway" && !takeawayEnabled) return;
      setFulfillmentState(next);
    },
    [deliveryEnabled, takeawayEnabled]
  );

  const clearCart = useCallback(() => {
    setLines([]);
  }, []);

  const items = useMemo(
    () => resolveCartItems(lines, menuItems),
    [lines, menuItems]
  );
  const totals = useMemo(
    () => calculateCartTotals(items, fulfillment, configuredDeliveryFeeInr),
    [items, fulfillment, configuredDeliveryFeeInr]
  );

  const getItemQuantity = useCallback(
    (itemId: string) => lines.find((line) => line.itemId === itemId)?.quantity ?? 0,
    [lines]
  );

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      items,
      fulfillment,
      isHydrated,
      deliveryEnabled,
      takeawayEnabled,
      configuredDeliveryFeeInr,
      isSupabaseLive,
      tenantSlug,
      ...totals,
      addItem,
      incrementItem,
      decrementItem,
      setQuantity,
      removeItem,
      setFulfillment,
      clearCart,
      getItemQuantity,
    }),
    [
      lines,
      items,
      fulfillment,
      isHydrated,
      deliveryEnabled,
      takeawayEnabled,
      configuredDeliveryFeeInr,
      isSupabaseLive,
      tenantSlug,
      totals,
      addItem,
      incrementItem,
      decrementItem,
      setQuantity,
      removeItem,
      setFulfillment,
      clearCart,
      getItemQuantity,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}

      {/* Non-intrusive Add-to-Cart Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 rounded-xl border border-gold-400/60 bg-maroon-950 px-4 py-3 text-cream-50 shadow-2xl"
        >
          <CheckCircle2
            className="h-4 w-4 shrink-0 text-gold-300"
            aria-hidden="true"
          />
          <p className="text-xs font-medium leading-snug text-cream-100">
            {toastMessage}
          </p>
          <Link
            href="/cart"
            onClick={() => setToastMessage(null)}
            className="ml-1 inline-flex shrink-0 items-center gap-1 rounded-full bg-gold-400 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-maroon-950 transition-colors hover:bg-gold-300"
          >
            <ShoppingBag className="h-3 w-3" aria-hidden="true" />
            Cart
          </Link>
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
