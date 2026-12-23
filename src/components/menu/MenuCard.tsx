import { Eye, Flame } from "lucide-react";
import type { MenuItem } from "@/types/restaurant";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { DietaryBadge } from "./DietaryBadge";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { DishImage } from "./DishImage";
import { AddToCartControl } from "@/components/cart/AddToCartControl";

interface MenuCardProps {
  dish: MenuItem;
  onViewDetails: (dish: MenuItem) => void;
}

export function MenuCard({ dish, onViewDetails }: MenuCardProps) {
  const isUnavailable = dish.availability === "unavailable";

  return (
    <article
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-xl border border-cream-300/90 bg-cream-50 transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/80 hover:shadow-[0_16px_38px_-18px_rgba(61,14,24,0.3)]",
        isUnavailable && "opacity-90"
      )}
    >
      {/* Image */}
      <button
        type="button"
        onClick={() => onViewDetails(dish)}
        aria-label={`View details for ${dish.name}`}
        className="relative aspect-[4/3] w-full overflow-hidden bg-maroon-900 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gold-400"
      >
        <DishImage
          src={dish.image}
          alt={dish.name}
          category={dish.category}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className={cn(
            "transition-transform duration-500 ease-out group-hover:scale-105",
            isUnavailable && "grayscale-[35%]"
          )}
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-maroon-950/60 via-transparent to-transparent"
          aria-hidden="true"
        />

        {dish.isSignature && (
          <span className="absolute left-3.5 top-3.5 rounded-full border border-gold-300/65 bg-maroon-950/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur-sm">
            Signature
          </span>
        )}

        <div className="absolute right-3.5 top-3.5">
          <AvailabilityBadge status={dish.availability} className="shadow-sm" />
        </div>
      </button>

      {/* Body */}
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <DietaryBadge dietary={dish.dietary} />
            <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-gold-600">
              {dish.category}
            </span>
          </div>

          {dish.spiceLevel && (
            <div
              className="flex items-center gap-0.5"
              title={`Spice level ${dish.spiceLevel} of 3`}
              aria-label={`Spice level ${dish.spiceLevel} of 3`}
            >
              {[1, 2, 3].map((level) => (
                <Flame
                  key={level}
                  className={cn(
                    "h-3 w-3",
                    level <= dish.spiceLevel!
                      ? "fill-maroon-700 text-maroon-700"
                      : "text-cream-300"
                  )}
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex items-baseline justify-between gap-3">
          <h3 className="font-serif text-2xl font-semibold leading-snug text-maroon-900">
            {dish.name}
          </h3>
          <div className="shrink-0 text-right">
            <span className="block text-base font-semibold tracking-wide text-maroon-800">
              {formatCurrencyINR(dish.priceInr)}
            </span>
            <span className="block text-[9px] font-medium uppercase tracking-[0.12em] text-ink-muted">
              Sample
            </span>
          </div>
        </div>

        <p className="mt-2.5 line-clamp-3 flex-1 text-sm leading-relaxed text-ink-muted">
          {dish.description}
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2.5 border-t border-cream-200 pt-4">
          <button
            type="button"
            onClick={() => onViewDetails(dish)}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-maroon-800/30 bg-cream-100 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.13em] text-maroon-900 transition-all hover:border-maroon-900 hover:bg-cream-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            View Details
          </button>

          <AddToCartControl dish={dish} size="sm" />
        </div>
      </div>
    </article>
  );
}
