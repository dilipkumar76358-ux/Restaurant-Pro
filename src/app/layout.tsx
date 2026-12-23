import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { Navbar } from "@/components/layout/Navbar";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/cart/CartProvider";
import { getStorefrontInfo, getStorefrontMenu } from "@/lib/storefront";
import { resolveCurrentTenant } from "@/lib/tenant";
import { buildRestaurantJsonLd, getSiteBaseUrl } from "@/lib/seo";
import "./globals.css";

const cormorantGaramond = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-cormorant-garamond",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-plus-jakarta-sans",
  display: "swap",
});

const SITE_TITLE = "Pista House Kurnool | Royal Hyderabadi Cuisine";
const SITE_DESCRIPTION =
  "Pista House in Kurnool, Andhra Pradesh. Explore Hyderabadi biryanis, haleem, kebabs, curries, online ordering, and table reservations.";

export const metadata: Metadata = {
  metadataBase: new URL(getSiteBaseUrl()),
  title: {
    default: SITE_TITLE,
    template: "%s | Pista House Kurnool",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    "Pista House Kurnool",
    "Hyderabadi Biryani Kurnool",
    "Indian Restaurant Kurnool",
    "Table Reservation Kurnool",
    "Online Food Order Kurnool",
  ],
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: "Pista House Kurnool",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const [menuPayload, infoPayload, tenant] = await Promise.all([
    getStorefrontMenu(),
    getStorefrontInfo(),
    resolveCurrentTenant(),
  ]);

  const jsonLd = buildRestaurantJsonLd({
    name: infoPayload.settings.displayName,
    description: infoPayload.settings.tagline || SITE_DESCRIPTION,
    phone: infoPayload.settings.phone,
    addressLines: infoPayload.settings.addressLines,
  });

  return (
    <html
      lang="en"
      className={`${cormorantGaramond.variable} ${plusJakartaSans.variable}`}
    >
      <body className="flex min-h-screen flex-col bg-cream-100 text-ink antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CartProvider
          tenantSlug={tenant.restaurant?.slug}
          menuItems={menuPayload.items}
          deliveryEnabled={infoPayload.settings.deliveryEnabled}
          takeawayEnabled={infoPayload.settings.takeawayEnabled}
          deliveryFeeInr={infoPayload.settings.deliveryFeeInr}
          isSupabaseLive={menuPayload.source === "supabase"}
        >
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
