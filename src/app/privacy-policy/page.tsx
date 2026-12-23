import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getStorefrontInfo } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How customer account, order, and reservation data is handled.",
};

export default async function PrivacyPolicyPage() {
  const { settings } = await getStorefrontInfo();

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading eyebrow="Policies" title="Privacy Policy" tone="dark" />
        </Container>
      </section>

      <Container className="pt-12">
        <div className="mx-auto max-w-3xl space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 text-sm leading-relaxed text-ink-muted sm:p-10">
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              1. Information We Collect
            </h2>
            <p className="mt-2">
              When you register, place an order, or book a table with{" "}
              <strong className="text-maroon-900">{settings.displayName}</strong>,
              we collect only the details needed to fulfill your request: your
              name, mobile number, email address, delivery address (for
              delivery orders), and order/reservation notes.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              2. Payment Security
            </h2>
            <p className="mt-2">
              We do not store credit/debit card numbers, CVV codes, or UPI PINs
              on our servers. Online payments are processed directly through
              Razorpay&apos;s encrypted checkout and verified server-side via
              cryptographic signatures.
            </p>
          </section>
          <section>
            <h2 className="font-serif text-2xl font-semibold text-maroon-900">
              3. Data Protection &amp; Access
            </h2>
            <p className="mt-2">
              Customer accounts and orders are protected by authentication and
              database Row Level Security (RLS) so customers can only view their
              own records. For privacy inquiries, contact us at{" "}
              <span className="font-medium text-maroon-900">{settings.email}</span>.
            </p>
          </section>
        </div>
      </Container>
    </div>
  );
}
