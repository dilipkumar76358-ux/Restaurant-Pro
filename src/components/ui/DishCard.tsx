import Image from "next/image";
import Link from "next/link";
import { Flame } from "lucide-react";
import type { MenuItem } from "@/types/restaurant";
import { AddToCartControl } from "@/components/cart/AddToCartControl";
import { formatCurrencyINR, cn } from "@/lib/utils";

interface DishCardProps {
  dish: MenuItem;
  showImage?: boolean;
}

export function DishCard({ dish, showImage = true }: DishCardProps) {
  const isVeg = dish.dietary === "veg";

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-xl border border-cream-300/90 bg-cream-50 transition-all duration-300 hover:-translate-y-1 hover:border-gold-400/70 hover:shadow-[0_14px_34px_-16px_rgba(61,14,24,0.28)]">
      {showImage && dish.image && (
        <div className="relative aspect-[4/3] w-full overflow-hidden bg-maroon-900">
          <Image
            src={dish.image}
            alt={dish.name}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-maroon-950/55 via-transparent to-transparent"
            aria-hidden="true"
          />
          {dish.isSignature && (
            <span className="absolute left-3.5 top-3.5 rounded-full border border-gold-300/60 bg-maroon-950/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur-sm">
              House Signature
            </span>
          )}
        </div>
      )}

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="mb-2.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={cn(
                "flex h-4 w-4 items-center justify-center rounded-[3px] border",
                isVeg ? "border-emerald-700" : "border-maroon-700"
              )}
              title={isVeg ? "Vegetarian" : "Non-Vegetarian"}
            >
              <span
                className={cn(
                  "h-2 w-2 rounded-full",
                  isVeg ? "bg-emerald-700" : "bg-maroon-700"
                )}
              />
            </span>
            <span className="text-[11px] font-medium uppercase tracking-[0.16em] text-gold-600">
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
          <span className="shrink-0 text-sm font-semibold tracking-wide text-maroon-800">
            {formatCurrencyINR(dish.priceInr)}
          </span>
        </div>

        <p className="mt-2.5 flex-1 text-sm leading-relaxed text-ink-muted">
          {dish.description}
        </p>

        {dish.servingNote && (
          <p className="mt-3 text-xs font-medium italic text-ink-muted/90">
            {dish.servingNote}
          </p>
        )}

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-cream-200 pt-4">
          <Link
            href="/menu"
            className="inline-flex min-h-[40px] items-center text-xs font-semibold uppercase tracking-[0.13em] text-maroon-900 hover:text-gold-600"
          >
            View Details
          </Link>
          <AddToCartControl dish={dish} size="sm" />
        </div>
      </div>
    </article>
  );
}
