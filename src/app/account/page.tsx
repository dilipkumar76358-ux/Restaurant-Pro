import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck, ShoppingBag, ArrowRight } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import { AccountProfileForm } from "@/components/auth/AccountProfileForm";
import { LogoutButton } from "@/components/auth/LogoutButton";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  formatRoleLabel,
  getAuthorizedUserContext,
  isAnyStaffRole,
} from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "My Account",
  description: "Protected customer account page for Pista House Kurnool.",
};

export const dynamic = "force-dynamic";

export default async function AccountPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="bg-cream-100 pb-20">
        <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-16 text-cream-50">
          <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
          <Container className="relative z-10">
            <SectionHeading
              eyebrow="Customer Account"
              title="My Account"
              tone="dark"
            />
          </Container>
        </section>
        <Container className="pt-10">
          <PlaceholderBanner
            badge="Configuration Needed"
            title="Supabase Credentials Not Configured Yet"
            description="To activate customer registration, login, and protected account pages, add your NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local and run the SQL migrations documented in SUPABASE_SETUP.md."
          />
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/login"
              className="rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800"
            >
              Sign In Page
            </Link>
            <Link
              href="/menu"
              className="rounded-full border border-maroon-800/35 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:bg-cream-200"
            >
              Browse Menu
            </Link>
          </div>
        </Container>
      </div>
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    redirect("/login?next=/account");
  }

  const canAccessAdmin = isAnyStaffRole(ctx);

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50 lg:py-16">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Protected Account"
            title={ctx.profile.full_name || "Your Account"}
            tone="dark"
            description={`Signed in as ${ctx.email}`}
          />
        </Container>
      </section>

      <Container className="pt-10">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-8 lg:col-span-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-4">
              <div>
                <h2 className="font-serif text-3xl font-semibold text-maroon-900">
                  Profile Details
                </h2>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Role:{" "}
                  <strong className="font-semibold text-maroon-800">
                    {formatRoleLabel(ctx.effectiveRole)}
                  </strong>
                </p>
              </div>
              <LogoutButton />
            </div>

            <AccountProfileForm profile={ctx.profile} />
          </div>

          <aside className="space-y-6 lg:col-span-5">
            {canAccessAdmin && (
              <div className="rounded-2xl border border-gold-400/45 bg-maroon-900 p-6 text-cream-50">
                <div className="flex items-center gap-2 text-gold-300">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                  <span className="text-xs font-semibold uppercase tracking-[0.18em]">
                    Authorized Staff
                  </span>
                </div>
                <h3 className="mt-3 font-serif text-2xl font-semibold">
                  Restaurant Admin Workspace
                </h3>
                <p className="mt-1.5 text-sm text-cream-200/85">
                  Your account holds <strong>{formatRoleLabel(ctx.effectiveRole)}</strong> access. Manage menu items, offers, banners, and restaurant settings.
                </p>
                <Link
                  href="/admin"
                  className="mt-5 inline-flex items-center gap-2 rounded-full bg-gold-400 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-950 hover:bg-gold-300"
                >
                  Open Admin Dashboard
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}

            <div className="rounded-2xl border border-cream-300 bg-cream-50 p-6">
              <div className="flex items-center gap-2 text-maroon-900">
                <ShoppingBag className="h-5 w-5 text-gold-600" aria-hidden="true" />
                <h3 className="font-serif text-2xl font-semibold">
                  Orders &amp; Cart
                </h3>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-ink-muted">
                View your placed orders, track kitchen preparation progress, or
                review items saved in your cart.
              </p>
              <div className="mt-4 flex flex-wrap gap-4">
                <Link
                  href="/orders"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-maroon-900 hover:text-gold-600"
                >
                  View My Orders
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/cart"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted hover:text-maroon-900"
                >
                  Open Shopping Cart
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </aside>
        </div>
      </Container>
    </div>
  );
}
