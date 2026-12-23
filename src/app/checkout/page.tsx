import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { CheckoutView } from "@/components/cart/CheckoutView";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { isRazorpayConfigured } from "@/lib/razorpay";

export const metadata: Metadata = {
  title: "Checkout",
  description:
    "Review your order, apply promo codes, choose Cash on Delivery or Razorpay online payment, and place your order.",
};

export const dynamic = "force-dynamic";

export default function CheckoutPage() {
  const supabaseLive = isSupabaseConfigured();
  const razorpayEnabled = isRazorpayConfigured();

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow={supabaseLive ? "Secure Checkout" : "Demo Checkout"}
            title={supabaseLive ? "Complete Your Order" : "Checkout Preview"}
            tone="dark"
            description={
              supabaseLive
                ? "Confirm your delivery or takeaway details and pay via Razorpay (UPI, Cards, Net Banking) or Cash on Delivery."
                : "Enter your delivery or takeaway details to validate a sample order preview against our server."
            }
          />
        </Container>
      </section>

      <Container className="pt-10">
        {!supabaseLive && (
          <PlaceholderBanner
            badge="DEMO Checkout Only"
            title="Orders Are Not Yet Transmitted to Pista House"
            description="Submitting this form validates your inputs, prices, and quantities on our server and generates a DEMO reference only. No order is sent to the restaurant and no real payment integration exists yet."
          />
        )}

        <CheckoutView razorpayEnabled={razorpayEnabled} />
      </Container>
    </div>
  );
}
