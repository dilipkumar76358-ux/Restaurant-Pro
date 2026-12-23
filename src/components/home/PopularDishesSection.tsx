import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { POPULAR_DISHES } from "@/data/menu";
import type { DishCategory, MenuItem } from "@/types/restaurant";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { DishCard } from "@/components/ui/DishCard";

interface PopularDishesSectionProps {
  items?: MenuItem[];
  categories?: DishCategory[];
  isSupabaseLive?: boolean;
}

export function PopularDishesSection({
  items,
  categories = [],
  isSupabaseLive = false,
}: PopularDishesSectionProps) {
  const sourceList =
    items && items.length > 0
      ? items.filter((d) => d.availability !== "unavailable")
      : POPULAR_DISHES;

  const flagged = sourceList.filter((d) => d.isPopular || d.isSignature);
  const featured = (flagged.length > 0 ? flagged : sourceList).slice(0, 4);

  return (
    <section className="bg-cream-100 py-16 lg:py-24">
      <Container>
        <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
          <SectionHeading
            eyebrow="From Our Kitchen"
            title="Popular Signature Dishes"
            align="left"
            description={
              isSupabaseLive
                ? "Explore our signature Hyderabadi classics and add dishes directly to your cart."
                : "A curated preview of our most-loved Hyderabadi classics (sample menu & INR prices)."
            }
          />

          <Link
            href="/menu"
            className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-full border border-maroon-800/35 bg-cream-50 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.15em] text-maroon-900 transition-all hover:border-maroon-800 hover:bg-maroon-900 hover:text-cream-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            View Full Menu
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {categories.length > 0 && (
          <div className="mt-8 flex gap-2 overflow-x-auto pb-2">
            {categories.map((cat) => (
              <Link
                key={cat}
                href="/menu"
                className="shrink-0 rounded-full border border-cream-300 bg-cream-50 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900 transition-colors hover:border-gold-400 hover:bg-maroon-900 hover:text-cream-50"
              >
                {cat}
              </Link>
            ))}
          </div>
        )}

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {featured.map((dish) => (
            <DishCard key={dish.id} dish={dish} showImage />
          ))}
        </div>
      </Container>
    </section>
  );
}
