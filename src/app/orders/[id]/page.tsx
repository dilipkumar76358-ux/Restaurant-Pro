import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { OrderTrackerView } from "@/components/orders/OrderTrackerView";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OrderRecord } from "@/types/database";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const metadata: Metadata = {
  title: "Order Details",
  description: "Live order tracking and receipt details.",
};

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);

  if (!isSupabaseConfigured()) {
    redirect("/orders");
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    redirect(`/login?next=/orders/${id}`);
  }

  if (!UUID_RE.test(id)) {
    notFound();
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    notFound();
  }

  const { data } = await supabase
    .from("orders")
    .select("*, order_items(*)")
    .eq("id", id)
    .eq("customer_user_id", ctx.userId)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const order = data as OrderRecord;

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Order Tracking"
            title={`Order ${order.order_ref}`}
            tone="dark"
          />
        </Container>
      </section>

      <Container className="pt-10">
        <OrderTrackerView
          initialOrder={order}
          showPaymentSuccess={query.payment === "success"}
        />
      </Container>
    </div>
  );
}
