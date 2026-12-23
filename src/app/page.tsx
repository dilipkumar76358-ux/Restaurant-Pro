import { HeroSection } from "@/components/home/HeroSection";
import { IntroSection } from "@/components/home/IntroSection";
import { PopularDishesSection } from "@/components/home/PopularDishesSection";
import { VisitBanner } from "@/components/home/VisitBanner";
import { LiveAnnouncements } from "@/components/home/LiveAnnouncements";
import { getStorefrontInfo } from "@/lib/storefront";

export default async function HomePage() {
  const storefront = await getStorefrontInfo();

  return (
    <>
      <LiveAnnouncements
        announcementText={storefront.settings.announcementText}
        announcementActive={storefront.settings.announcementActive}
        banners={storefront.banners}
        promotions={storefront.promotions}
      />
      <HeroSection />
      <IntroSection />
      <PopularDishesSection />
      <VisitBanner />
    </>
  );
}
