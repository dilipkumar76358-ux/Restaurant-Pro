import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { UpdatePasswordForm } from "@/components/auth/UpdatePasswordForm";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Set a new password for your authenticated RestaurantPro account.",
};

export const dynamic = "force-dynamic";

export default async function ResetPasswordPage() {
  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    redirect("/login?next=/account/reset-password");
  }

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50 lg:py-16">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Account Security"
            title="Update Password"
            tone="dark"
            description={`Updating password for ${ctx.email}`}
          />
        </Container>
      </section>

      <Container className="pt-12">
        <UpdatePasswordForm />
      </Container>
    </div>
  );
}
