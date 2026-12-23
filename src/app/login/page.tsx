import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { AuthForm } from "@/components/auth/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your Pista House Kurnool customer or staff account.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50 lg:py-16">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Account Access"
            title="Welcome Back"
            tone="dark"
            description="Sign in securely with Supabase Auth to view your profile or access authorized staff tools."
          />
        </Container>
      </section>

      <Container className="pt-12">
        <AuthForm
          mode="login"
          supabaseConfigured={configured}
          redirectTo={params.next}
          initialError={params.error}
        />
      </Container>
    </div>
  );
}
