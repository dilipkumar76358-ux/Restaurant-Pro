import { Award, Clock, ShieldCheck, Truck } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";

interface WhyChooseUsSectionProps {
  deliveryEnabled: boolean;
  takeawayEnabled: boolean;
  estimatedPrepMinutes: number;
}

export function WhyChooseUsSection({
  deliveryEnabled,
  takeawayEnabled,
  estimatedPrepMinutes,
}: WhyChooseUsSectionProps) {
  const pillars = [
    {
      icon: Award,
      title: "Authentic Dum Craft",
      description:
        "Slow-cooked Hyderabadi biryanis, haleem, and charcoal kebabs prepared with whole Deccan spices.",
    },
    {
      icon: Clock,
      title: "Fresh Preparation",
      description: `Dishes are prepared fresh to order with an estimated kitchen prep time of ~${estimatedPrepMinutes} minutes.`,
    },
    {
      icon: Truck,
      title: "Flexible Ordering",
      description:
        deliveryEnabled && takeawayEnabled
          ? "Convenient doorstep delivery and counter takeaway pickup available."
          : deliveryEnabled
            ? "Doorstep delivery available across configured Kurnool areas."
            : takeawayEnabled
              ? "Fast counter takeaway pickup at our Kurnool branch."
              : "Browse our menu and book a table online for dine-in.",
    },
    {
      icon: ShieldCheck,
      title: "Direct & Transparent",
      description:
        "Clear menu pricing, live order tracking, and instant table reservation confirmation.",
    },
  ];

  return (
    <section className="border-y border-cream-200 bg-cream-50 py-16 lg:py-24">
      <Container>
        <SectionHeading
          eyebrow="Why Choose Us"
          title="Crafted for Kurnool Dining"
          description="Thoughtful hospitality, fresh preparation, and seamless online ordering."
        />

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-cream-300 bg-cream-100/60 p-6 transition-colors hover:border-gold-400"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-400/50 bg-maroon-900 text-gold-300">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="mt-5 font-serif text-2xl font-semibold text-maroon-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
