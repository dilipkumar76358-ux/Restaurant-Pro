import { HeroSection } from "@/components/home/HeroSection";
import { IntroSection } from "@/components/home/IntroSection";
import { PopularDishesSection } from "@/components/home/PopularDishesSection";
import { WhyChooseUsSection } from "@/components/home/WhyChooseUsSection";
import { HomeLocationSection } from "@/components/home/HomeLocationSection";
import { VisitBanner } from "@/components/home/VisitBanner";
import { LiveAnnouncements } from "@/components/home/LiveAnnouncements";
import { getStorefrontInfo, getStorefrontMenu } from "@/lib/storefront";

export default async function HomePage() {
  const [storefront, menu] = await Promise.all([
    getStorefrontInfo(),
    getStorefrontMenu(),
  ]);

  return (
    <>
      <LiveAnnouncements
        announcementText={storefront.settings.announcementText}
        announcementActive={storefront.settings.announcementActive}
        banners={storefront.banners}
        promotions={storefront.promotions}
      />
      <HeroSection />
      <PopularDishesSection
        items={menu.items}
        categories={menu.categories}
        isSupabaseLive={menu.source === "supabase"}
      />
      <WhyChooseUsSection
        deliveryEnabled={storefront.settings.deliveryEnabled}
        takeawayEnabled={storefront.settings.takeawayEnabled}
        estimatedPrepMinutes={storefront.settings.estimatedPrepMinutes}
      />
      <IntroSection />
      <HomeLocationSection
        displayName={storefront.settings.displayName}
        phone={storefront.settings.phone}
        email={storefront.settings.email}
        addressLines={storefront.settings.addressLines}
        hours={storefront.settings.hours}
        deliveryAreasNote={storefront.settings.deliveryAreasNote}
      />
      <VisitBanner />
    </>
  );
}
