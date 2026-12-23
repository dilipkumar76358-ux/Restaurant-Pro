"use client";

import { ShoppingBag, Ban } from "lucide-react";
import type { MenuItem } from "@/types/restaurant";
import { cn } from "@/lib/utils";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";

interface AddToCartControlProps {
  dish: MenuItem;
  size?: "sm" | "md";
  className?: string;
}

export function AddToCartControl({
  dish,
  size = "sm",
  className,
}: AddToCartControlProps) {
  const { addItem, incrementItem, decrementItem, getItemQuantity, isHydrated } =
    useCart();

  if (dish.availability === "unavailable") {
    return (
      <button
        type="button"
        disabled
        className={cn(
          "inline-flex cursor-not-allowed items-center justify-center gap-1.5 rounded-full border border-stone-300 bg-stone-100 font-semibold uppercase tracking-[0.13em] text-stone-500",
          size === "sm" ? "px-3.5 py-2 text-[10px]" : "px-5 py-2.5 text-xs",
          className
        )}
      >
        <Ban className="h-3.5 w-3.5" aria-hidden="true" />
        Unavailable
      </button>
    );
  }

  const quantity = isHydrated ? getItemQuantity(dish.id) : 0;

  if (quantity > 0) {
    return (
      <QuantityStepper
        quantity={quantity}
        itemName={dish.name}
        onDecrement={() => decrementItem(dish.id)}
        onIncrement={() => incrementItem(dish.id)}
        size={size}
        tone="maroon"
        className={className}
      />
    );
  }

  return (
    <button
      type="button"
      onClick={() => addItem(dish.id, 1)}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-full bg-maroon-900 font-semibold uppercase tracking-[0.13em] text-cream-50 shadow-sm transition-all hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
        size === "sm" ? "px-3.5 py-2 text-[10px]" : "px-5 py-2.5 text-xs",
        className
      )}
    >
      <ShoppingBag className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
      Add to Cart
    </button>
  );
}
