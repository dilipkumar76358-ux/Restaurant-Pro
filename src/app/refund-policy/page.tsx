import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getStorefrontInfo } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Cancellation, Refund & Delivery Policy",
  description: "Order cancellation, payment refund, and delivery guidelines.",
};

export default async function RefundPolicyPage() {
  const { settings } = await getStorefrontInfo();

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Policies"
            title="Cancellation, Refund &amp; Delivery Policy"
            tone="dark"
          />
        </Container>
      </section>

      <Container className="pt-12">
        <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 text-sm leading-relaxed text-ink-muted sm:p-10">
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              1. Order Cancellations
            </h2>
            <p className="mt-2">
              Once kitchen preparation has begun, orders generally cannot be
              cancelled. If the restaurant declines or cancels an order due to
              item unavailability, you will be notified via your order status.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              2. Online Payment Refunds
            </h2>
            <p className="mt-2">
              For verified online payments cancelled or refunded by the
              restaurant, refunds are initiated to the original payment method
              through Razorpay and typically reflect within standard banking
              timelines (5–7 business days).
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              3. Delivery &amp; Pickup
            </h2>
            <p className="mt-2">
              Delivery charges, minimum order rules, and estimated preparation
              times are configured by{" "}
              <strong className="text-maroon-900">{settings.displayName}</strong>{" "}
              and displayed before checkout. For order support, contact{" "}
              <span className="font-medium text-maroon-900">{settings.phone}</span>.
            </p>
          </section>
        </div>
      </Container>
    </div>
  );
}
