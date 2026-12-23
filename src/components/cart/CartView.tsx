"use client";

import Link from "next/link";
import { ShoppingBag, Trash2, ArrowLeft, ArrowRight } from "lucide-react";
import { formatCurrencyINR } from "@/lib/utils";
import { DishImage } from "@/components/menu/DishImage";
import { DietaryBadge } from "@/components/menu/DietaryBadge";
import { useCart } from "./CartProvider";
import { QuantityStepper } from "./QuantityStepper";
import { FulfillmentSelector } from "./FulfillmentSelector";
import { OrderSummaryCard } from "./OrderSummaryCard";

export function CartView() {
  const {
    items,
    fulfillment,
    isHydrated,
    deliveryEnabled,
    takeawayEnabled,
    configuredDeliveryFeeInr,
    isSupabaseLive,
    itemCount,
    subtotalInr,
    deliveryFeeInr,
    totalInr,
    incrementItem,
    decrementItem,
    removeItem,
    setFulfillment,
    clearCart,
  } = useCart();

  if (!isHydrated) {
    return (
      <div
        role="status"
        aria-label="Loading shopping cart"
        className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12"
      >
        <div className="space-y-4 lg:col-span-8">
          {[1, 2].map((key) => (
            <div
              key={key}
              className="flex animate-pulse gap-4 rounded-2xl border border-cream-300 bg-cream-50 p-5"
            >
              <div className="h-24 w-28 shrink-0 rounded-xl bg-cream-200" />
              <div className="flex-1 space-y-3 py-1">
                <div className="h-5 w-1/2 rounded bg-cream-200" />
                <div className="h-4 w-1/3 rounded bg-cream-200" />
                <div className="h-8 w-32 rounded-full bg-cream-200" />
              </div>
            </div>
          ))}
        </div>
        <div className="h-72 animate-pulse rounded-2xl border border-cream-300 bg-cream-50 lg:col-span-4" />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mt-10 rounded-2xl border border-dashed border-gold-500/60 bg-cream-50 px-6 py-16 text-center sm:py-20">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
          <ShoppingBag className="h-7 w-7" aria-hidden="true" />
        </div>
        <h2 className="mt-6 font-serif text-3xl font-semibold text-maroon-900 sm:text-4xl">
          Your Cart Is Empty
        </h2>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-muted">
          Explore our demonstration menu to add biryanis, starters, kebabs,
          curries, breads, desserts, or beverages to your cart.
        </p>
        <Link
          href="/menu"
          className="mt-8 inline-flex items-center gap-2 rounded-full bg-maroon-900 px-7 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 shadow-sm transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Browse Menu
        </Link>
      </div>
    );
  }

  return (
    <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
      {/* Left: Cart items + fulfillment selector */}
      <div className="space-y-8 lg:col-span-8">
        {/* Fulfillment */}
        <section aria-labelledby="fulfillment-heading">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <h2
              id="fulfillment-heading"
              className="font-serif text-2xl font-semibold text-maroon-900"
            >
              Choose Order Type
            </h2>
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-gold-600">
              {isSupabaseLive ? "Order Preference" : "Demo Preference"}
            </span>
          </div>
          <FulfillmentSelector
            value={fulfillment}
            onChange={setFulfillment}
            deliveryEnabled={deliveryEnabled}
            takeawayEnabled={takeawayEnabled}
            deliveryFeeInr={configuredDeliveryFeeInr}
            isLive={isSupabaseLive}
          />
        </section>

        {/* Line items */}
        <section aria-labelledby="cart-items-heading">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-gold-400/40 pb-3">
            <h2
              id="cart-items-heading"
              className="font-serif text-2xl font-semibold text-maroon-900 sm:text-3xl"
            >
              Selected Items ({itemCount})
            </h2>
            <button
              type="button"
              onClick={clearCart}
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-800 transition-colors hover:text-maroon-600 focus-visible:outline-none focus-visible:underline"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Cart
            </button>
          </div>

          <ul className="space-y-4">
            {items.map(({ item, quantity, lineTotalInr }) => (
              <li
                key={item.id}
                className="flex flex-col gap-4 rounded-2xl border border-cream-300 bg-cream-50 p-4 shadow-sm sm:flex-row sm:items-center sm:p-5"
              >
                {/* Product image */}
                <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-maroon-900 sm:w-32">
                  <DishImage
                    src={item.image}
                    alt={item.name}
                    category={item.category}
                    sizes="(max-width: 640px) 100vw, 128px"
                  />
                </div>

                {/* Details */}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <DietaryBadge dietary={item.dietary} />
                    <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-gold-600">
                      {item.category}
                    </span>
                  </div>

                  <h3 className="mt-1 font-serif text-2xl font-semibold leading-snug text-maroon-900">
                    {item.name}
                  </h3>

                  <p className="mt-1 text-xs text-ink-muted">
                    {formatCurrencyINR(item.priceInr)} each (sample price)
                    {item.portionSize ? ` · ${item.portionSize}` : ""}
                  </p>

                  {/* Mobile & desktop controls */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <QuantityStepper
                        quantity={quantity}
                        itemName={item.name}
                        onDecrement={() => decrementItem(item.id)}
                        onIncrement={() => incrementItem(item.id)}
                        disableDecrement={quantity <= 1}
                        size="sm"
                      />

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        aria-label={`Remove ${item.name} from cart`}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-medium text-ink-muted transition-colors hover:bg-maroon-100 hover:text-maroon-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Remove
                      </button>
                    </div>

                    <div className="text-right">
                      <span className="block text-[10px] font-medium uppercase tracking-[0.12em] text-ink-muted">
                        Subtotal
                      </span>
                      <span className="font-serif text-2xl font-semibold text-maroon-800">
                        {formatCurrencyINR(lineTotalInr)}
                      </span>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-6">
            <Link
              href="/menu"
              className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 transition-colors hover:text-gold-600"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Continue Browsing Menu
            </Link>
          </div>
        </section>
      </div>

      {/* Right: Summary & Checkout CTA */}
      <div className="lg:sticky lg:top-28 lg:col-span-4">
        <OrderSummaryCard
          totals={{ itemCount, subtotalInr, deliveryFeeInr, totalInr }}
          fulfillment={fulfillment}
          isLive={isSupabaseLive}
          footerAction={
            <Link
              href="/checkout"
              className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-maroon-900 px-6 py-3.5 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 shadow-sm transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
            >
              {isSupabaseLive ? "Proceed to Checkout" : "Proceed to Demo Checkout"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          }
        />
      </div>
    </div>
  );
}
