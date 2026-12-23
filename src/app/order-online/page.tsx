import type { Metadata } from "next";
import Link from "next/link";
import {
  ShoppingBag,
  ClipboardList,
  Truck,
  ShieldCheck,
  ArrowRight,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";

export const metadata: Metadata = {
  title: "Order Online (Demo Flow)",
  description:
    "Try the Phase 3 demonstration cart and checkout flow for Pista House Kurnool. No real payments or restaurant order transmission yet.",
};

const DEMO_STEPS = [
  {
    icon: ClipboardList,
    step: "Step 01",
    title: "Browse Menu & Add Items",
    description:
      "Add biryanis, starters, kebabs, curries, breads, desserts, or beverages from the interactive menu.",
  },
  {
    icon: ShoppingBag,
    step: "Step 02",
    title: "Manage Persistent Cart",
    description:
      "Increase or decrease quantities, remove items, and keep your cart saved across page refreshes via localStorage.",
  },
  {
    icon: Truck,
    step: "Step 03",
    title: "Choose Delivery or Takeaway",
    description:
      "Pick delivery (with address validation) or free takeaway pickup preview for Kurnool.",
  },
  {
    icon: ShieldCheck,
    step: "Step 04",
    title: "Demo Server Validation",
    description:
      "Prices and quantities are recomputed on the server without charging payment or transmitting orders to Pista House.",
  },
];

export default function OrderOnlinePage() {
  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Phase 3 · Demo Ordering"
            title="Order Online"
            tone="dark"
            description="Try our working shopping cart and demo checkout flow using illustrative menu items and sample INR prices."
          />
        </Container>
      </section>

      <Container className="pt-10">
        <PlaceholderBanner
          badge="Demo Mode Only"
          title="No Real Payments or Restaurant Transmission Yet"
          description="Adding items to cart, updating quantities, and running demo checkout work locally with server-side validation. Orders are NOT transmitted to Pista House, Kurnool, and no payment gateway is connected."
        />

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {DEMO_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="flex flex-col rounded-xl border border-cream-300 bg-cream-50 p-6"
              >
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full border border-gold-400/50 bg-maroon-100/70 text-maroon-800">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-600">
                    {item.step}
                  </span>
                </div>
                <h2 className="mt-5 font-serif text-2xl font-semibold text-maroon-900">
                  {item.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-10 rounded-xl border border-gold-400/45 bg-cream-50 p-8 text-center sm:p-12">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
            <ShoppingBag className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-5 font-serif text-3xl font-semibold text-maroon-900">
            Ready to Try the Demo Order Flow?
          </h2>
          <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted">
            Start by adding dishes from the menu, then open your cart to pick
            delivery or takeaway and test our validated demo checkout.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 transition-colors hover:bg-maroon-800"
            >
              Browse Menu &amp; Add Items
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/cart"
              className="inline-flex items-center gap-2 rounded-full border border-maroon-800/35 px-6 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 transition-colors hover:bg-cream-200"
            >
              Open Shopping Cart
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
