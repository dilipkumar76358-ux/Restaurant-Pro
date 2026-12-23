import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { getStorefrontMenu } from "@/lib/storefront";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { MenuExplorer } from "@/components/menu/MenuExplorer";

export const metadata: Metadata = {
  title: "Menu",
  description:
    "Browse the Pista House Kurnool menu across Biryani, Starters, Kebabs, Curries, Indian Breads, Desserts, and Beverages.",
};

export const dynamic = "force-dynamic";

export default async function MenuPage() {
  const menu = await getStorefrontMenu();

  return (
    <div className="bg-cream-100 pb-20">
      {/* Page header */}
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50 lg:py-20">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow={
              menu.source === "supabase"
                ? "Live Restaurant Menu"
                : "Demonstration Menu"
            }
            title="Explore Our Menu"
            tone="dark"
            description="Search, filter by category or dietary preference, and inspect dish details across curated Deccan dining categories."
          />
        </Container>
      </section>

      <Container className="pt-10">
        {menu.isSuspended ? (
          <PlaceholderBanner
            badge="Restaurant Suspended"
            title={`${menu.restaurantName ?? "This restaurant"} Is Temporarily Unavailable`}
            description={
              menu.errorMessage ??
              "This restaurant's public menu is temporarily paused by the platform administrator."
            }
          />
        ) : menu.source === "supabase" ? (
          <PlaceholderBanner
            badge="Live Supabase Data"
            title="Showing Published Menu Items"
            description="Only published and active dishes configured in the Admin Dashboard appear here. Add dishes to your cart to place an order online."
          />
        ) : (
          <PlaceholderBanner
            badge="Demonstration Data"
            title="Sample Menu, Pricing & Illustrative Photos — Not Verified"
            description={
              menu.errorMessage ??
              "Supabase credentials are not configured yet, so illustrative demonstration dishes and INR prices are displayed. Add .env.local credentials (see SUPABASE_SETUP.md) to serve live menu updates."
            }
          />
        )}

        {!menu.isSuspended && (
          <MenuExplorer items={menu.items} categories={menu.categories} />
        )}

        {/* Cart & demo checkout callout */}
        <div className="mt-16 flex flex-col items-start justify-between gap-4 rounded-xl border border-cream-300 bg-cream-50 p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-maroon-900">
              Ready to review your cart?
            </h3>
            <p className="mt-1 text-sm text-ink-muted">
              {menu.source === "supabase"
                ? "Your added items are saved locally. Proceed to your cart to choose delivery or takeaway and complete your order."
                : "Your added items are saved locally. Demo checkout validates orders without charging payment or sending them to Pista House."}
            </p>
          </div>
          <Link
            href="/cart"
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500"
          >
            View Shopping Cart
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </Container>
    </div>
  );
}
