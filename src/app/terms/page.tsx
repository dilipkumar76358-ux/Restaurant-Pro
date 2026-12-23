import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getStorefrontInfo } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Terms of use for online ordering and table reservations.",
};

export default async function TermsPage() {
  const { settings } = await getStorefrontInfo();

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Policies"
            title="Terms &amp; Conditions"
            tone="dark"
          />
        </Container>
      </section>

      <Container className="pt-12">
        <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 text-sm leading-relaxed text-ink-muted sm:p-10">
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              1. Menu &amp; Pricing
            </h2>
            <p className="mt-2">
              Menu availability, portion notes, and INR prices displayed on{" "}
              <strong className="text-maroon-900">{settings.displayName}</strong>{" "}
              are subject to change by the restaurant. Final order totals are
              verified on the server at the time of checkout.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              2. Orders &amp; Acceptance
            </h2>
            <p className="mt-2">
              All orders and table reservation requests are subject to kitchen
              capacity, operating hours, and confirmation by restaurant staff.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              3. Third-Party Ordering Platforms
            </h2>
            <p className="mt-2">
              External links to Zomato or Swiggy (when enabled) take you to
              third-party platforms governed by their respective terms, pricing,
              and delivery policies.
            </p>
          </section>
        </div>
      </Container>
    </div>
  );
}
