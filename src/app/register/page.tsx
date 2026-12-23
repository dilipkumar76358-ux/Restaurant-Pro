import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { AuthForm } from "@/components/auth/AuthForm";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Create Customer Account",
  description: "Register a standard customer account with Pista House Kurnool.",
};

export default function RegisterPage() {
  const configured = isSupabaseConfigured();

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50 lg:py-16">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Customer Registration"
            title="Join Pista House"
            tone="dark"
            description="Create a customer account to manage your saved contact details and future order history."
          />
        </Container>
      </section>

      <Container className="pt-12">
        <AuthForm mode="register" supabaseConfigured={configured} />
      </Container>
    </div>
  );
}
