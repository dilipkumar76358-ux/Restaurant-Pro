import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { CartView } from "@/components/cart/CartView";

export const metadata: Metadata = {
  title: "Shopping Cart (Demo)",
  description:
    "Review items, adjust quantities, choose delivery or takeaway, and proceed to demo checkout for Pista House Kurnool.",
};

export default function CartPage() {
  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Phase 3 · Demo Ordering"
            title="Your Shopping Cart"
            tone="dark"
            description="Review your selected demonstration dishes, adjust quantities, and choose delivery or takeaway."
          />
        </Container>
      </section>

      <Container className="pt-10">
        <PlaceholderBanner
          badge="Demo Cart"
          title="Cart Saved Locally — Ordering Is Demonstration Only"
          description="Your cart persists in your browser via localStorage and uses sample INR pricing. Orders are not yet transmitted to Pista House and no real payment is collected."
        />

        <CartView />
      </Container>
    </div>
  );
}
