import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { POPULAR_DISHES } from "@/data/menu";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { DishCard } from "@/components/ui/DishCard";

export function PopularDishesSection() {
  return (
    <section className="bg-cream-100 py-20 lg:py-28">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="From Our Kitchen"
            title="Popular Signature Dishes"
            align="left"
            description="A curated preview of our most-loved Hyderabadi classics. Menu items, descriptions, and INR prices below are sample Phase 1 data."
          />

          <Link
            href="/menu"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-maroon-800/35 bg-cream-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-maroon-900 transition-all hover:border-maroon-800 hover:bg-maroon-900 hover:text-cream-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            View Full Menu
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_DISHES.map((dish) => (
            <DishCard key={dish.id} dish={dish} showImage />
          ))}
        </div>
      </Container>
    </section>
  );
}
