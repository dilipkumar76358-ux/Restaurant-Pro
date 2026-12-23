import type { Metadata } from "next";
import Link from "next/link";
import {
  ShoppingBag,
  ExternalLink,
  ArrowRight,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getStorefrontInfo } from "@/lib/storefront";
import { formatCurrencyINR } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Order Online",
  description:
    "Order directly from Pista House Kurnool or choose Zomato and Swiggy partner ordering links.",
};

export const dynamic = "force-dynamic";

export default async function OrderOnlinePage() {
  const { settings } = await getStorefrontInfo();
  const hasExternalLinks = Boolean(settings.zomatoUrl || settings.swiggyUrl);

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Direct &amp; Partner Ordering"
            title="Order Online"
            tone="dark"
            description="Choose to order directly from our website for delivery or pickup, or use an official food delivery partner link."
          />
        </Container>
      </section>

      <Container className="pt-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
          {/* Option 1: Direct Website Ordering */}
          <div className="flex flex-col justify-between rounded-2xl border border-gold-400/50 bg-cream-50 p-7 shadow-sm sm:p-9">
            <div>
              <span className="inline-flex rounded-full bg-maroon-900 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-gold-300">
                Option 1 · Recommended
              </span>
              <h2 className="mt-4 font-serif text-3xl font-semibold text-maroon-900">
                Order Directly From Our Website
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Browse our full menu, apply restaurant coupon codes, and order
                directly with transparent pricing and live order tracking.
              </p>

              <ul className="mt-5 space-y-2.5 text-sm text-ink">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <span>
                    {settings.deliveryEnabled
                      ? `Delivery available (${settings.deliveryFeeInr > 0 ? formatCurrencyINR(settings.deliveryFeeInr) : "Free"})`
                      : "Delivery currently paused"}
                    {settings.takeawayEnabled ? " · Takeaway pickup available" : ""}
                  </span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="h-4 w-4 shrink-0 text-gold-600" aria-hidden="true" />
                  <span>
                    Estimated kitchen prep time: ~{settings.estimatedPrepMinutes} mins
                  </span>
                </li>
                {settings.minOrderInr > 0 && (
                  <li className="flex items-center gap-2 text-xs text-ink-muted">
                    Minimum order amount: {formatCurrencyINR(settings.minOrderInr)}
                  </li>
                )}
              </ul>
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/menu"
                className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 hover:bg-maroon-800"
              >
                <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                Browse Menu &amp; Order
              </Link>
              <Link
                href="/cart"
                className="inline-flex items-center gap-1.5 rounded-full border border-maroon-900/30 px-5 py-3 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:bg-cream-200"
              >
                Open Cart
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Option 2: Zomato & Swiggy */}
          <div className="flex flex-col justify-between rounded-2xl border border-cream-300 bg-cream-50 p-7 shadow-sm sm:p-9">
            <div>
              <span className="inline-flex rounded-full border border-gold-400/50 bg-cream-100 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-maroon-900">
                Option 2 · External Partners
              </span>
              <h2 className="mt-4 font-serif text-3xl font-semibold text-maroon-900">
                Order Through Zomato or Swiggy
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                Prefer ordering via a third-party delivery app? Selecting a
                partner link below opens the external platform in a new tab
                outside our website.
              </p>

              {hasExternalLinks ? (
                <div className="mt-6 space-y-3">
                  {settings.zomatoUrl && (
                    <a
                      href={settings.zomatoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-rose-300 bg-rose-50 px-5 py-3.5 text-sm font-semibold text-rose-950 transition-colors hover:bg-rose-100"
                    >
                      <span>Order on Zomato (External Site)</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                  {settings.swiggyUrl && (
                    <a
                      href={settings.swiggyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 text-sm font-semibold text-amber-950 transition-colors hover:bg-amber-100"
                    >
                      <span>Order on Swiggy (External Site)</span>
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              ) : (
                <div className="mt-6 rounded-xl border border-dashed border-cream-300 bg-cream-100/70 p-4 text-xs leading-relaxed text-ink-muted">
                  Official Zomato and Swiggy links have not been configured by
                  the restaurant yet. You can add them anytime in{" "}
                  <strong className="text-maroon-900">
                    Restaurant Settings
                  </strong>{" "}
                  or order directly from our website using Option 1.
                </div>
              )}
            </div>

            <p className="mt-6 text-[11px] text-ink-muted">
              Note: Orders placed on Zomato or Swiggy are governed by their
              respective platform menus, fees, and delivery tracking.
            </p>
          </div>
        </div>
      </Container>
    </div>
  );
}
