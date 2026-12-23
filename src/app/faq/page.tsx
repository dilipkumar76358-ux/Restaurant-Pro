import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Frequently asked questions about ordering, payments, delivery, takeaway, and table reservations at Pista House Kurnool.",
};

const FAQS = [
  {
    q: "How do I place a food order online?",
    a: "Browse our Menu, add your preferred dishes to your cart, choose Delivery or Takeaway, sign in to your customer account, and complete checkout.",
  },
  {
    q: "What payment methods are supported?",
    a: "When online payments are enabled by the restaurant, we support UPI, Debit/Credit Cards, Net Banking, and Wallets via Razorpay, as well as Cash on Delivery / Counter pickup where configured.",
  },
  {
    q: "Can I also order via Zomato or Swiggy?",
    a: "Yes — visit our Order Online page to order directly from our website or open our official Zomato/Swiggy partner links when configured by the restaurant.",
  },
  {
    q: "How do table reservations work?",
    a: "Visit Book a Table (/reservations), pick a date and an available IST time slot, enter your party size and contact details, and submit. You will receive a reference number (RES-...) immediately.",
  },
  {
    q: "How can I track my order or cancel a reservation?",
    a: "Sign in and visit My Orders (/orders) for live preparation updates, or visit Book a Table (/reservations) to view and cancel upcoming pending/confirmed reservations.",
  },
];

export default function FaqPage() {
  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Help Center"
            title="Frequently Asked Questions"
            tone="dark"
            description="Answers to common questions about ordering, payments, and table bookings."
          />
        </Container>
      </section>

      <Container className="pt-12">
        <div className="mx-auto max-w-3xl space-y-4">
          {FAQS.map((item) => (
            <div
              key={item.q}
              className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm"
            >
              <h2 className="font-serif text-2xl font-semibold text-maroon-900">
                {item.q}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                {item.a}
              </p>
            </div>
          ))}

          <div className="pt-4 text-center">
            <Link
              href="/contact"
              className="inline-flex rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
            >
              Contact Support
            </Link>
          </div>
        </div>
      </Container>
    </div>
  );
}
