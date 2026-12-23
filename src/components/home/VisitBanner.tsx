import Link from "next/link";
import { ShoppingBag, CalendarDays } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

export function VisitBanner() {
  return (
    <section className="relative overflow-hidden bg-maroon-900 py-20 text-cream-50 lg:py-24">
      <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
      <Container className="relative z-10">
        <div className="mx-auto max-w-3xl rounded-2xl border border-gold-400/40 bg-maroon-950/75 px-6 py-12 text-center shadow-xl backdrop-blur-sm sm:px-12 sm:py-16">
          <SectionHeading
            eyebrow="Plan Your Experience"
            title="Dine With Us or Order Soon"
            tone="dark"
            description="Online ordering and live table reservations are planned for upcoming phases of RestaurantPro. Preview the placeholder pages below to see how each guest flow is structured."
          />

          <div className="mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/order-online"
              className="inline-flex items-center gap-2 rounded-full border border-gold-400/80 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-gold-200 transition-colors hover:bg-gold-400/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-300"
            >
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
              Order Online Preview
            </Link>
            <Link
              href="/reservations"
              className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-maroon-950 transition-colors hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              Reservations Preview
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
