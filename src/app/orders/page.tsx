import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, ReceiptText } from "lucide-react";
import { Container } from "@/components/ui/Container";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { PlaceholderBanner } from "@/components/ui/PlaceholderBanner";
import {
  OrderStatusBadge,
  PaymentStatusBadge,
} from "@/components/orders/OrderStatusBadge";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getAuthorizedUserContext } from "@/lib/supabase/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatCurrencyINR } from "@/lib/utils";
import type { OrderRecord } from "@/types/database";

export const metadata: Metadata = {
  title: "My Orders",
  description: "View and track your orders at Pista House Kurnool.",
};

export const dynamic = "force-dynamic";

export default async function MyOrdersPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="bg-cream-100 pb-20">
        <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50">
          <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
          <Container className="relative z-10">
            <SectionHeading eyebrow="Order History" title="My Orders" tone="dark" />
          </Container>
        </section>
        <Container className="pt-10">
          <PlaceholderBanner
            badge="Configuration Needed"
            title="Supabase Credentials Not Configured Yet"
            description="Configure Supabase environment variables and run the Phase 8 migration to enable live customer order history."
          />
        </Container>
      </div>
    );
  }

  const ctx = await getAuthorizedUserContext();
  if (!ctx) {
    redirect("/login?next=/orders");
  }

  const supabase = await createSupabaseServerClient();
  const { data } = supabase
    ? await supabase
        .from("orders")
        .select("*, order_items(*)")
        .eq("customer_user_id", ctx.userId)
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const orders = (data ?? []) as OrderRecord[];

  return (
    <div className="bg-cream-100 pb-20">
      <section className="relative overflow-hidden border-b border-gold-400/30 bg-maroon-900 py-14 text-cream-50">
        <div className="bg-royal-pattern absolute inset-0" aria-hidden="true" />
        <Container className="relative z-10">
          <SectionHeading
            eyebrow="Customer Account"
            title="My Orders"
            description="Track live preparation updates and review your past orders."
            tone="dark"
          />
        </Container>
      </section>

      <Container className="pt-10">
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gold-500/60 bg-cream-50 px-6 py-16 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
              <ReceiptText className="h-6 w-6" aria-hidden="true" />
            </div>
            <h2 className="mt-5 font-serif text-3xl font-semibold text-maroon-900">
              No Orders Yet
            </h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-ink-muted">
              You haven&apos;t placed any orders yet. Explore our menu to start
              an order.
            </p>
            <Link
              href="/menu"
              className="mt-7 inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 hover:bg-maroon-800"
            >
              Browse Menu
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ul className="space-y-4">
            {orders.map((order) => {
              const itemCount = (order.order_items ?? []).reduce(
                (sum, item) => sum + item.quantity,
                0
              );
              return (
                <li
                  key={order.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-cream-300 bg-cream-50 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-serif text-2xl font-semibold text-maroon-900">
                        {order.order_ref}
                      </span>
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.payment_status} />
                    </div>
                    <p className="text-xs text-ink-muted">
                      {new Date(order.created_at).toLocaleString("en-IN", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      · <span className="capitalize">{order.fulfillment}</span> ·{" "}
                      {itemCount} {itemCount === 1 ? "item" : "items"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-5 sm:justify-end">
                    <div className="text-left sm:text-right">
                      <span className="block text-[10px] font-semibold uppercase tracking-[0.12em] text-ink-muted">
                        Total
                      </span>
                      <span className="font-serif text-2xl font-semibold text-maroon-800">
                        {formatCurrencyINR(order.total_inr)}
                      </span>
                    </div>
                    <Link
                      href={`/orders/${order.id}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-maroon-900 px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 transition-colors hover:bg-maroon-800"
                    >
                      Track
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Container>
    </div>
  );
}
