"use client";

import { Truck, Store } from "lucide-react";
import type { FulfillmentType } from "@/types/restaurant";
import { DEMO_DELIVERY_FEE_INR } from "@/lib/cart";
import { cn, formatCurrencyINR } from "@/lib/utils";

interface FulfillmentSelectorProps {
  value: FulfillmentType;
  onChange: (value: FulfillmentType) => void;
  deliveryEnabled?: boolean;
  takeawayEnabled?: boolean;
  deliveryFeeInr?: number;
  isLive?: boolean;
}

export function FulfillmentSelector({
  value,
  onChange,
  deliveryEnabled = true,
  takeawayEnabled = true,
  deliveryFeeInr = DEMO_DELIVERY_FEE_INR,
  isLive = false,
}: FulfillmentSelectorProps) {
  const options: Array<{
    value: FulfillmentType;
    label: string;
    subtitle: string;
    feeLabel: string;
    disabled: boolean;
    icon: typeof Truck;
  }> = [
    {
      value: "delivery",
      label: "Delivery",
      subtitle: deliveryEnabled
        ? isLive
          ? "Address required at checkout"
          : "Address required at demo checkout"
        : "Currently unavailable",
      feeLabel: deliveryEnabled
        ? deliveryFeeInr > 0
          ? isLive
            ? `${formatCurrencyINR(deliveryFeeInr)} fee`
            : `${formatCurrencyINR(deliveryFeeInr)} demo fee`
          : "Free"
        : "Disabled",
      disabled: !deliveryEnabled,
      icon: Truck,
    },
    {
      value: "takeaway",
      label: "Takeaway",
      subtitle: takeawayEnabled
        ? isLive
          ? "Pickup at restaurant counter"
          : "Pickup preview at Kurnool branch"
        : "Currently unavailable",
      feeLabel: takeawayEnabled ? "Free" : "Disabled",
      disabled: !takeawayEnabled,
      icon: Store,
    },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Order fulfillment method"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {options.map((option) => {
        const Icon = option.icon;
        const selected = value === option.value;

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={option.disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              "flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-50",
              selected
                ? "border-maroon-900 bg-maroon-900 text-cream-50 shadow-sm"
                : "border-cream-300 bg-cream-50 text-ink hover:border-gold-400"
            )}
          >
            <div
              className={cn(
                "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border",
                selected
                  ? "border-gold-400/60 bg-maroon-800 text-gold-300"
                  : "border-gold-400/45 bg-cream-100 text-maroon-800"
              )}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-serif text-xl font-semibold leading-tight">
                  {option.label}
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]",
                    selected
                      ? "bg-gold-400/25 text-gold-200"
                      : "bg-cream-200 text-maroon-900"
                  )}
                >
                  {option.feeLabel}
                </span>
              </div>
              <p
                className={cn(
                  "mt-1 text-xs leading-snug",
                  selected ? "text-cream-200/85" : "text-ink-muted"
                )}
              >
                {option.subtitle}
              </p>
            </div>
          </button>
        );
      })}
    </div>
  );
}
