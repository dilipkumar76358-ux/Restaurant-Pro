import Link from "next/link";
import { Sparkles, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import type { BannerRecord, PromotionRecord } from "@/types/database";

interface LiveAnnouncementsProps {
  announcementText: string;
  announcementActive: boolean;
  banners: BannerRecord[];
  promotions: PromotionRecord[];
}

/**
 * Renders live admin-managed announcement bar, banners, and festival offers
 * only when active records exist in Supabase. Keeps the homepage unchanged
 * when Supabase is unconfigured or nothing is published yet.
 */
export function LiveAnnouncements({
  announcementText,
  announcementActive,
  banners,
  promotions,
}: LiveAnnouncementsProps) {
  const showAnnouncement = announcementActive && announcementText.trim().length > 0;
  const hasBanners = banners.length > 0;
  const hasPromotions = promotions.length > 0;

  if (!showAnnouncement && !hasBanners && !hasPromotions) {
    return null;
  }

  return (
    <>
      {showAnnouncement && (
        <div className="border-b border-gold-400/35 bg-maroon-900 py-2.5 text-center text-xs font-medium tracking-wide text-gold-200">
          <Container>
            <span className="inline-flex items-center gap-2">
              <Sparkles className="h-3.5 w-3.5 text-gold-300" aria-hidden="true" />
              {announcementText}
            </span>
          </Container>
        </div>
      )}

      {(hasBanners || hasPromotions) && (
        <section className="border-b border-cream-300 bg-cream-100 py-10">
          <Container className="space-y-6">
            {banners.map((banner) => (
              <div
                key={banner.id}
                className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-gold-400/45 bg-maroon-900 px-6 py-6 text-cream-50 sm:flex-row sm:items-center sm:px-8"
              >
                <div>
                  <p className="font-serif text-2xl font-semibold text-gold-200 sm:text-3xl">
                    {banner.title}
                  </p>
                  {banner.subtitle && (
                    <p className="mt-1 text-sm text-cream-200/85">
                      {banner.subtitle}
                    </p>
                  )}
                </div>
                <Link
                  href={banner.cta_href || "/menu"}
                  className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-950 hover:bg-gold-300"
                >
                  {banner.cta_label || "Explore Menu"}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            ))}

            {hasPromotions && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {promotions.map((promo) => (
                  <div
                    key={promo.id}
                    className="rounded-xl border border-gold-400/45 bg-cream-50 p-5 shadow-sm"
                  >
                    <span className="rounded-full bg-maroon-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-maroon-900">
                      {promo.badge_label || "Festival Offer"}
                    </span>
                    <h3 className="mt-3 font-serif text-2xl font-semibold text-maroon-900">
                      {promo.title}
                    </h3>
                    <p className="mt-1 text-sm font-semibold text-gold-600">
                      {promo.discount_type === "percentage"
                        ? `${promo.discount_value}% Off`
                        : `₹${promo.discount_value} Off`}
                    </p>
                    {promo.description && (
                      <p className="mt-1.5 text-xs text-ink-muted">
                        {promo.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Container>
        </section>
      )}
    </>
  );
}
