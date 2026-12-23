import type { Metadata } from "next";
import Link from "next/link";
import { MapPin, Phone, Mail, Clock, ExternalLink, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { getStorefrontInfo } from "@/lib/storefront";

export const metadata: Metadata = {
  title: "Contact & Directions",
  description:
    "Visit or contact Pista House Kurnool — view our address, opening hours, phone, email, and ordering options.",
};

export const dynamic = "force-dynamic";

export default async function ContactPage() {
  const { settings } = await getStorefrontInfo();
  const mapsQuery = encodeURIComponent(
    [settings.displayName, ...settings.addressLines].join(", ")
  );

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Visit Us"
            title="Contact &amp; Directions"
            tone="dark"
            description="Reach our Kurnool branch for dine-in reservations, takeaway pickup, or direct website orders."
          />
        </Container>
      </section>

      <Container className="pt-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-8 lg:col-span-7">
            <h2 className="font-serif text-3xl font-semibold text-maroon-900">
              {settings.displayName}
            </h2>
            <p className="text-sm text-ink-muted">{settings.tagline}</p>

            <dl className="space-y-5 border-t border-cream-200 pt-5 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-1 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900">
                    Address
                  </dt>
                  <dd className="mt-1 text-ink-muted">
                    {settings.addressLines.map((line) => (
                      <span key={line} className="block">
                        {line}
                      </span>
                    ))}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900">
                    Phone
                  </dt>
                  <dd className="mt-1 text-ink-muted">{settings.phone}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900">
                    Email
                  </dt>
                  <dd className="mt-1 text-ink-muted">{settings.email}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-gold-600" aria-hidden="true" />
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900">
                    Opening Hours
                  </dt>
                  <dd className="mt-1 space-y-1 text-ink-muted">
                    {settings.hours.map((entry) => (
                      <p key={entry.days}>
                        <strong className="text-maroon-900">{entry.days}:</strong>{" "}
                        {entry.hours}
                      </p>
                    ))}
                  </dd>
                </div>
              </div>
            </dl>

            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapsQuery}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
              >
                Open in Google Maps
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                href="/reservations"
                className="inline-flex items-center gap-2 rounded-full border border-maroon-900/30 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:bg-cream-200"
              >
                Book a Table
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          </div>

          <aside className="space-y-6 rounded-2xl border border-gold-400/40 bg-maroon-900 p-7 text-cream-50 shadow-sm lg:col-span-5">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-300">
              Ordering &amp; Support
            </p>
            <h3 className="font-serif text-3xl font-semibold">
              How Can We Help?
            </h3>
            <p className="text-sm leading-relaxed text-cream-200/85">
              {settings.deliveryAreasNote
                ? settings.deliveryAreasNote
                : "Order directly from our website for delivery or takeaway pickup, or reserve a dining table online."}
            </p>
            <div className="space-y-2.5 pt-2 text-xs">
              <Link
                href="/order-online"
                className="flex items-center justify-between rounded-xl border border-gold-400/35 bg-maroon-950/60 px-4 py-3 font-semibold text-gold-200 hover:bg-maroon-800"
              >
                <span>Order Online / Zomato &amp; Swiggy</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/faq"
                className="flex items-center justify-between rounded-xl border border-gold-400/35 bg-maroon-950/60 px-4 py-3 font-semibold text-gold-200 hover:bg-maroon-800"
              >
                <span>Frequently Asked Questions</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/refund-policy"
                className="flex items-center justify-between rounded-xl border border-gold-400/35 bg-maroon-950/60 px-4 py-3 font-semibold text-gold-200 hover:bg-maroon-800"
              >
                <span>Cancellation &amp; Refund Policy</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </aside>
        </div>
      </Container>
    </div>
  );
}
