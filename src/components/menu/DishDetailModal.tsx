"use client";

import { useEffect } from "react";
import Link from "next/link";
import { X, Flame, CheckCircle2, Info, ArrowRight } from "lucide-react";
import type { MenuItem } from "@/types/restaurant";
import { cn, formatCurrencyINR } from "@/lib/utils";
import { DietaryBadge } from "./DietaryBadge";
import { AvailabilityBadge } from "./AvailabilityBadge";
import { DishImage } from "./DishImage";
import { AddToCartControl } from "@/components/cart/AddToCartControl";

interface DishDetailModalProps {
  dish: MenuItem | null;
  onClose: () => void;
}

export function DishDetailModal({ dish, onClose }: DishDetailModalProps) {
  useEffect(() => {
    if (!dish) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [dish, onClose]);

  if (!dish) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-maroon-950/75 p-4 backdrop-blur-sm sm:p-6"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dish-detail-title"
        onClick={(event) => event.stopPropagation()}
        className="relative grid max-h-[90vh] w-full max-w-4xl grid-cols-1 overflow-y-auto rounded-2xl border border-gold-400/45 bg-cream-50 shadow-2xl md:grid-cols-12 md:overflow-hidden"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dish details"
          className="absolute right-3.5 top-3.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-gold-300/60 bg-maroon-950/85 text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        {/* Left large photograph */}
        <div className="relative aspect-[4/3] w-full bg-maroon-900 md:col-span-6 md:aspect-auto md:min-h-[420px]">
          <DishImage
            src={dish.image}
            alt={dish.name}
            category={dish.category}
            sizes="(max-width: 768px) 100vw, 50vw"
            className={cn(dish.availability === "unavailable" && "grayscale-[30%]")}
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-maroon-950/60 via-transparent to-transparent"
            aria-hidden="true"
          />
          {dish.isSignature && (
            <span className="absolute left-4 top-4 rounded-full border border-gold-300/65 bg-maroon-950/85 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-gold-200 backdrop-blur-sm">
              House Signature
            </span>
          )}
        </div>

        {/* Right detail content */}
        <div className="flex flex-col p-6 sm:p-8 md:col-span-6 md:max-h-[90vh] md:overflow-y-auto">
          <div className="flex flex-wrap items-center gap-2.5 pr-8">
            <span className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-600">
              {dish.category}
            </span>
            <AvailabilityBadge status={dish.availability} />
          </div>

          <h2
            id="dish-detail-title"
            className="mt-3 font-serif text-3xl font-semibold leading-tight text-maroon-900 sm:text-4xl"
          >
            {dish.name}
          </h2>

          {/* Price & portion */}
          <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-b border-cream-200 pb-4">
            <div className="flex items-baseline gap-2">
              <span className="font-serif text-3xl font-semibold text-maroon-800">
                {formatCurrencyINR(dish.priceInr)}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-muted">
                Sample INR Price
              </span>
            </div>
            {dish.portionSize && (
              <span className="text-xs font-medium text-ink-muted">
                {dish.portionSize}
              </span>
            )}
          </div>

          {/* Meta badges */}
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <DietaryBadge dietary={dish.dietary} showLabel />

            {dish.spiceLevel && (
              <div className="flex items-center gap-1.5 text-xs font-medium text-ink-muted">
                <div className="flex items-center gap-0.5" aria-hidden="true">
                  {[1, 2, 3].map((level) => (
                    <Flame
                      key={level}
                      className={cn(
                        "h-3.5 w-3.5",
                        level <= dish.spiceLevel!
                          ? "fill-maroon-700 text-maroon-700"
                          : "text-cream-300"
                      )}
                    />
                  ))}
                </div>
                <span>
                  Spice Level {dish.spiceLevel}/3
                </span>
              </div>
            )}
          </div>

          {/* Rich description */}
          <p className="mt-5 text-sm leading-relaxed text-ink sm:text-[15px]">
            {dish.longDescription ?? dish.description}
          </p>

          {/* Culinary highlights */}
          {dish.highlights && dish.highlights.length > 0 && (
            <ul className="mt-5 space-y-2">
              {dish.highlights.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-center gap-2 text-sm text-ink-muted"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-gold-600"
                    aria-hidden="true"
                  />
                  <span>{highlight}</span>
                </li>
              ))}
            </ul>
          )}

          {dish.servingNote && (
            <p className="mt-4 text-xs italic text-ink-muted">
              Serving note: {dish.servingNote}
            </p>
          )}

          {/* Demonstration data notice */}
          <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-gold-400/45 bg-cream-100 p-3.5 text-xs leading-relaxed text-ink-muted">
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-gold-600"
              aria-hidden="true"
            />
            <p>
              <strong className="font-semibold text-maroon-900">
                Demo Ordering Only:
              </strong>{" "}
              This dish, price, availability status, and photograph are
              illustrative demonstration content — not Pista House&apos;s verified
              menu or actual restaurant photography. Checkout is demo-only and
              does not send orders to the restaurant.
            </p>
          </div>

          {/* Footer actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3 pt-1">
            <AddToCartControl dish={dish} size="md" />
            <Link
              href="/cart"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-full border border-maroon-800/35 px-4 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 transition-colors hover:bg-maroon-900 hover:text-cream-50"
            >
              View Cart
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
