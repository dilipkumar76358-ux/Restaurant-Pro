import Image from "next/image";
import { Flame, Sparkles, UtensilsCrossed } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

const CRAFT_PILLARS = [
  {
    icon: Flame,
    title: "Traditional Dum Craft",
    description:
      "Sealed copper-handi cooking locks saffron steam, tender meat, and aged basmati aroma inside every serving.",
  },
  {
    icon: Sparkles,
    title: "House-Ground Spices",
    description:
      "Whole green cardamom, shahi jeera, rose petals, and warm Deccan aromatics blended in small batches.",
  },
  {
    icon: UtensilsCrossed,
    title: "Warm Family Dining",
    description:
      "Unhurried seating, rich maroon-and-brass interiors, and thoughtful service crafted for Kurnool gatherings.",
  },
];

export function IntroSection() {
  return (
    <section
      id="about"
      className="scroll-mt-20 border-b border-cream-200 bg-cream-50 py-20 lg:py-28"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-16">
          {/* Editorial interior photograph */}
          <div className="relative lg:col-span-6">
            <div
              className="pointer-events-none absolute -left-3 -top-3 hidden h-28 w-28 border-l-2 border-t-2 border-gold-400/75 sm:block"
              aria-hidden="true"
            />
            <div className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-gold-400/35 bg-maroon-900 shadow-[0_20px_48px_-20px_rgba(36,8,14,0.35)]">
              <Image
                src="/images/restaurant-interior.jpg"
                alt="Warm deep maroon and cream dining interior at Pista House Kurnool"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div
              className="pointer-events-none absolute -bottom-3 -right-3 hidden h-28 w-28 border-b-2 border-r-2 border-gold-400/75 sm:block"
              aria-hidden="true"
            />
          </div>

          {/* Story copy */}
          <div className="lg:col-span-6">
            <SectionHeading
              eyebrow="Our Story"
              title="A Royal Welcome to Kurnool"
              align="left"
              description="Inspired by centuries-old Hyderabadi kitchens, Pista House brings patient slow cooking, fragrant saffron rice, and generous hospitality together under one roof in Kurnool, Andhra Pradesh."
            />

            <p className="mt-4 text-sm leading-relaxed text-ink-muted sm:text-[15px]">
              From celebratory weekend family feasts to comforting evening bowls
              of haleem and cardamom chai, every dish on our planned menu honors
              craft over shortcuts.{" "}
              <em className="text-ink-muted/85">
                (Representative copy for the Phase 1 website foundation.)
              </em>
            </p>

            <div className="mt-9 space-y-5 border-t border-cream-200 pt-8">
              {CRAFT_PILLARS.map((pillar) => {
                const Icon = pillar.icon;
                return (
                  <div key={pillar.title} className="flex items-start gap-4">
                    <div className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-400/50 bg-maroon-100/70 text-maroon-800">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-maroon-900">
                        {pillar.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-muted">
                        {pillar.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
