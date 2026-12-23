import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarDays, ShoppingBag } from "lucide-react";
import { Container } from "@/components/ui/Container";

export function HeroSection() {
  return (
    <section className="relative flex min-h-[480px] items-center overflow-hidden bg-maroon-950 text-cream-50 sm:min-h-[580px] lg:min-h-[660px]">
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

      <Container className="relative z-10 py-14 sm:py-20 lg:py-24">
        <div className="max-w-2xl">
          <div className="mb-4 flex items-center gap-3">
            <span className="h-px w-10 bg-gold-400" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.28em] text-gold-300">
              Kurnool &middot; Andhra Pradesh
            </span>
          </div>

          <h1 className="font-serif text-4xl font-semibold leading-[1.08] tracking-tight text-cream-50 sm:text-6xl lg:text-7xl">
            Timeless Deccan Flavors,{" "}
            <span className="italic text-gold-300">Slow-Cooked</span> to Perfection
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-cream-100/90 sm:mt-6 sm:text-lg">
            Welcome to Pista House Kurnool — celebrating fragrant Hyderabadi
            dum biryani, velvet haleem, charcoal kebabs, and classic royal
            desserts.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3 sm:mt-9 sm:gap-4">
            <Link
              href="/menu"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-gold-400 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-maroon-950 shadow-md transition-all hover:bg-gold-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              Explore Menu
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <Link
              href="/order-online"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-gold-300/80 bg-maroon-900/75 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-gold-200 backdrop-blur-sm transition-all hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              <ShoppingBag className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Order Online
            </Link>

            <Link
              href="/reservations"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-cream-200/45 bg-maroon-950/45 px-6 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-cream-50 backdrop-blur-sm transition-all hover:border-gold-300 hover:bg-maroon-900/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-200"
            >
              <CalendarDays className="h-4 w-4 text-gold-300" aria-hidden="true" />
              Book a Table
            </Link>
          </div>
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
