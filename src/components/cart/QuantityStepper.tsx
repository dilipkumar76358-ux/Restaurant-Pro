"use client";

import { Minus, Plus } from "lucide-react";
import { MAX_ITEM_QUANTITY } from "@/lib/cart";
import { cn } from "@/lib/utils";

interface QuantityStepperProps {
  quantity: number;
  itemName: string;
  onDecrement: () => void;
  onIncrement: () => void;
  disableDecrement?: boolean;
  size?: "sm" | "md";
  tone?: "light" | "maroon";
  className?: string;
}

export function QuantityStepper({
  quantity,
  itemName,
  onDecrement,
  onIncrement,
  disableDecrement = false,
  size = "md",
  tone = "light",
  className,
}: QuantityStepperProps) {
  const isAtMax = quantity >= MAX_ITEM_QUANTITY;
  const isMaroon = tone === "maroon";

  return (
    <div
      role="group"
      aria-label={`Quantity for ${itemName}`}
      className={cn(
        "inline-flex items-center rounded-full border",
        isMaroon
          ? "border-gold-400/60 bg-maroon-900 text-cream-50"
          : "border-cream-300 bg-cream-100 text-maroon-900",
        className
      )}
    >
      <button
        type="button"
        onClick={onDecrement}
        disabled={disableDecrement}
        aria-label={`Decrease quantity of ${itemName}`}
        className={cn(
          "inline-flex items-center justify-center rounded-l-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:cursor-not-allowed disabled:opacity-40",
          size === "sm" ? "h-8 w-8" : "h-9 w-9",
          isMaroon ? "hover:bg-maroon-800" : "hover:bg-cream-200"
        )}
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>

      <span
        aria-live="polite"
        className={cn(
          "min-w-[2rem] text-center text-xs font-bold tabular-nums",
          size === "sm" ? "px-1" : "px-2"
        )}
      >
        {quantity}
      </span>

      <button
        type="button"
        onClick={onIncrement}
        disabled={isAtMax}
        aria-label={`Increase quantity of ${itemName}`}
        title={isAtMax ? `Maximum ${MAX_ITEM_QUANTITY} per item` : undefined}
        className={cn(
          "inline-flex items-center justify-center rounded-r-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-400 disabled:cursor-not-allowed disabled:opacity-40",
          size === "sm" ? "h-8 w-8" : "h-9 w-9",
          isMaroon ? "hover:bg-maroon-800" : "hover:bg-cream-200"
        )}
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}
