import type { DietaryType } from "@/types/restaurant";
import { cn } from "@/lib/utils";

interface DietaryBadgeProps {
  dietary: DietaryType;
  showLabel?: boolean;
  className?: string;
}

/**
 * Indian FSSAI-inspired square vegetarian / non-vegetarian indicator.
 */
export function DietaryBadge({
  dietary,
  showLabel = false,
  className,
}: DietaryBadgeProps) {
  const isVeg = dietary === "veg";

  return (
    <span
      className={cn("inline-flex items-center gap-1.5", className)}
      title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
    >
      <span
        className={cn(
          "flex h-4 w-4 shrink-0 items-center justify-center rounded-[3px] border bg-cream-50",
          isVeg ? "border-emerald-700" : "border-maroon-700"
        )}
        aria-hidden="true"
      >
        <span
          className={cn(
            "h-2 w-2 rounded-full",
            isVeg ? "bg-emerald-700" : "bg-maroon-700"
          )}
        />
      </span>
      {showLabel ? (
        <span
          className={cn(
            "text-[11px] font-semibold uppercase tracking-[0.14em]",
            isVeg ? "text-emerald-800" : "text-maroon-800"
          )}
        >
          {isVeg ? "Vegetarian" : "Non-Veg"}
        </span>
      ) : (
        <span className="sr-only">{isVeg ? "Vegetarian" : "Non-Vegetarian"}</span>
      )}
    </span>
  );
}
