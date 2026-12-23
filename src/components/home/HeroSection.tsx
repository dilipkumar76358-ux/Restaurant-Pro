import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { Container } from "@/components/ui/Container";

export function HeroSection() {
  return (
    <section className="relative flex min-h-[600px] items-center overflow-hidden bg-maroon-950 text-cream-50 lg:min-h-[680px]">
      {/* Background photograph */}
      <Image
        src="/images/hero-biryani.jpg"
        alt="Royal Hyderabadi Dum Biryani served in a hammered copper handi"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />

      {/* Rich maroon directional scrim so text has crisp contrast */}
      <div
        className="absolute inset-0 bg-gradient-to-r from-maroon-950/95 via-maroon-950/75 to-maroon-950/25"
        aria-hidden="true"
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-maroon-950/70 via-transparent to-maroon-950/30"
        aria-hidden="true"
      />

      <Container className="relative z-10 py-20 lg:py-24">
        <div className="max-w-2xl">
          <div className="mb-5 flex items-center gap-3">
            <span className="h-px w-10 bg-gold-400" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-gold-300">
              Kurnool &middot; Andhra Pradesh
            </span>
          </div>

          <h1 className="font-serif text-5xl font-semibold leading-[1.06] tracking-tight text-cream-50 sm:text-6xl lg:text-7xl">
            Timeless Deccan Flavors,{" "}
            <span className="italic text-gold-300">Slow-Cooked</span> to Perfection
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-cream-100/90 sm:text-lg">
            Welcome to Pista House Kurnool — a warm gathering place celebrating
            fragrant Hyderabadi dum biryani, velvet haleem, charcoal kebabs, and
            classic royal desserts.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Link
              href="/menu"
              className="inline-flex items-center gap-2 rounded-full bg-gold-400 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-maroon-950 shadow-md transition-all hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              Explore Sample Menu
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/reservations"
              className="inline-flex items-center gap-2 rounded-full border border-gold-300/75 bg-maroon-950/45 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-cream-50 backdrop-blur-sm transition-all hover:border-gold-300 hover:bg-maroon-900/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              <CalendarDays className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Book a Table
            </Link>
          </div>

          <p className="mt-8 text-xs tracking-wide text-cream-200/70">
            Phase 1 Website Preview &middot; Sample menu and placeholder imagery
            shown. Online ordering and table booking open in a future phase.
          </p>
        </div>
      </Container>

      {/* Delicate muted gold bottom hairline */}
      <div
        className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-gold-400/60 to-transparent"
        aria-hidden="true"
      />
    </section>
  );
}
