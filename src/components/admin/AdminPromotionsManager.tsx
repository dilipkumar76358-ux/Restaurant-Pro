"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Plus, Trash2, Upload, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import type { BannerRecord, CouponRecord, PromotionRecord } from "@/types/database";
import { cn } from "@/lib/utils";

interface AdminPromotionsManagerProps {
  restaurantId: string;
  initialPromotions: PromotionRecord[];
  initialCoupons: CouponRecord[];
  initialBanners: BannerRecord[];
  canEdit: boolean;
}

export function AdminPromotionsManager({
  restaurantId,
  initialPromotions,
  initialCoupons,
  initialBanners,
  canEdit,
}: AdminPromotionsManagerProps) {
  const [promotions, setPromotions] = useState(initialPromotions);
  const [coupons, setCoupons] = useState(initialCoupons);
  const [banners, setBanners] = useState(initialBanners);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [uploadingBanner, setUploadingBanner] = useState(false);

  // New promotion state
  const [promoTitle, setPromoTitle] = useState("");
  const [promoType, setPromoType] = useState<"percentage" | "fixed">("percentage");
  const [promoValue, setPromoValue] = useState("10");
  const [promoStarts, setPromoStarts] = useState("");
  const [promoEnds, setPromoEnds] = useState("");

  // New coupon state
  const [couponCode, setCouponCode] = useState("");
  const [couponType, setCouponType] = useState<"percentage" | "fixed">("fixed");
  const [couponValue, setCouponValue] = useState("100");
  const [couponMin, setCouponMin] = useState("499");
  const [couponEnds, setCouponEnds] = useState("");

  // New banner state
  const [bannerTitle, setBannerTitle] = useState("");
  const [bannerSubtitle, setBannerSubtitle] = useState("");
  const [bannerImageUrl, setBannerImageUrl] = useState("");
  const [bannerCtaHref, setBannerCtaHref] = useState("/menu");

  const createPromo = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/admin/promotions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurant_id: restaurantId,
        title: promoTitle,
        discount_type: promoType,
        discount_value: Number(promoValue),
        starts_at: promoStarts ? new Date(promoStarts).toISOString() : null,
        ends_at: promoEnds ? new Date(promoEnds).toISOString() : null,
        is_active: true,
      }),
    });
    const data = (await res.json()) as { promotion?: PromotionRecord; error?: string };
    if (!res.ok || !data.promotion) {
      setNotice({ type: "err", text: data.error ?? "Failed to create offer." });
      return;
    }
    setPromotions((prev) => [data.promotion!, ...prev]);
    setPromoTitle("");
    setNotice({ type: "ok", text: "Festival offer created." });
  };

  const togglePromo = async (promo: PromotionRecord) => {
    const res = await fetch(`/api/admin/promotions/${promo.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant_id: restaurantId, is_active: !promo.is_active }),
    });
    const data = (await res.json()) as { promotion?: PromotionRecord };
    if (res.ok && data.promotion) {
      setPromotions((prev) => prev.map((p) => (p.id === promo.id ? data.promotion! : p)));
    }
  };

  const deletePromo = async (id: string) => {
    const res = await fetch(`/api/admin/promotions/${id}?restaurantId=${restaurantId}`, {
      method: "DELETE",
    });
    if (res.ok) setPromotions((prev) => prev.filter((p) => p.id !== id));
  };

  const createCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/admin/coupons", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurant_id: restaurantId,
        code: couponCode,
        discount_type: couponType,
        discount_value: Number(couponValue),
        min_order_inr: Number(couponMin),
        ends_at: couponEnds ? new Date(couponEnds).toISOString() : null,
        is_active: true,
      }),
    });
    const data = (await res.json()) as { coupon?: CouponRecord; error?: string };
    if (!res.ok || !data.coupon) {
      setNotice({ type: "err", text: data.error ?? "Failed to create coupon." });
      return;
    }
    setCoupons((prev) => [data.coupon!, ...prev]);
    setCouponCode("");
    setNotice({ type: "ok", text: `Coupon ${data.coupon.code} created.` });
  };

  const toggleCoupon = async (coupon: CouponRecord) => {
    const res = await fetch(`/api/admin/coupons/${coupon.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant_id: restaurantId, is_active: !coupon.is_active }),
    });
    const data = (await res.json()) as { coupon?: CouponRecord };
    if (res.ok && data.coupon) {
      setCoupons((prev) => prev.map((c) => (c.id === coupon.id ? data.coupon! : c)));
    }
  };

  const deleteCoupon = async (id: string) => {
    const res = await fetch(`/api/admin/coupons/${id}?restaurantId=${restaurantId}`, {
      method: "DELETE",
    });
    if (res.ok) setCoupons((prev) => prev.filter((c) => c.id !== id));
  };

  const uploadBannerImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    try {
      const fd = new FormData();
      fd.append("bucket", "promo-banners");
      fd.append("restaurantId", restaurantId);
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = (await res.json()) as { publicUrl?: string; error?: string };
      if (!res.ok || !data.publicUrl) {
        setNotice({ type: "err", text: data.error ?? "Banner upload failed." });
        return;
      }
      setBannerImageUrl(data.publicUrl);
      setNotice({ type: "ok", text: "Banner image uploaded." });
    } finally {
      setUploadingBanner(false);
    }
  };

  const createBanner = async (e: FormEvent) => {
    e.preventDefault();
    setNotice(null);
    const res = await fetch("/api/admin/banners", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        restaurant_id: restaurantId,
        title: bannerTitle,
        subtitle: bannerSubtitle,
        image_url: bannerImageUrl,
        cta_href: bannerCtaHref,
        is_active: true,
      }),
    });
    const data = (await res.json()) as { banner?: BannerRecord; error?: string };
    if (!res.ok || !data.banner) {
      setNotice({ type: "err", text: data.error ?? "Failed to create banner." });
      return;
    }
    setBanners((prev) => [...prev, data.banner!]);
    setBannerTitle("");
    setBannerSubtitle("");
    setBannerImageUrl("");
    setNotice({ type: "ok", text: "Promotional banner published." });
  };

  const toggleBanner = async (banner: BannerRecord) => {
    const res = await fetch(`/api/admin/banners/${banner.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ restaurant_id: restaurantId, is_active: !banner.is_active }),
    });
    const data = (await res.json()) as { banner?: BannerRecord };
    if (res.ok && data.banner) {
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? data.banner! : b)));
    }
  };

  const deleteBanner = async (id: string) => {
    const res = await fetch(`/api/admin/banners/${id}?restaurantId=${restaurantId}`, {
      method: "DELETE",
    });
    if (res.ok) setBanners((prev) => prev.filter((b) => b.id !== id));
  };

  return (
    <div className="space-y-10">
      {notice && (
        <div
          role={notice.type === "err" ? "alert" : "status"}
          className={cn(
            "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium",
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-maroon-600/40 bg-maroon-100 text-maroon-900"
          )}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {notice.text}
        </div>
      )}

      {/* Festival Offers */}
      <section className="space-y-4">
        <h2 className="font-serif text-3xl font-semibold text-maroon-900">
          Festival Offers &amp; Promotions
        </h2>
        {canEdit && (
          <form onSubmit={createPromo} className="grid grid-cols-1 gap-3 rounded-xl border border-cream-300 bg-cream-50 p-5 md:grid-cols-6">
            <input
              required
              placeholder="Offer title (e.g. Festive Family Feast)"
              value={promoTitle}
              onChange={(e) => setPromoTitle(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm md:col-span-2"
            />
            <select
              value={promoType}
              onChange={(e) => setPromoType(e.target.value as "percentage" | "fixed")}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            >
              <option value="percentage">% Off</option>
              <option value="fixed">₹ Fixed</option>
            </select>
            <input
              required
              type="number"
              min={0}
              value={promoValue}
              onChange={(e) => setPromoValue(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <input
              type="date"
              aria-label="Start date"
              value={promoStarts}
              onChange={(e) => setPromoStarts(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <input
              type="date"
              aria-label="Expiry date"
              value={promoEnds}
              onChange={(e) => setPromoEnds(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-maroon-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-cream-50 hover:bg-maroon-800 md:col-span-2"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Create Offer
            </button>
          </form>
        )}

        <div className="space-y-2.5">
          {promotions.length === 0 ? (
            <p className="text-sm text-ink-muted">No festival offers created yet.</p>
          ) : (
            promotions.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-sm">
                <div>
                  <span className="font-semibold text-maroon-900">{p.title}</span>{" "}
                  <span className="text-xs text-gold-600">
                    ({p.discount_type === "percentage" ? `${p.discount_value}% off` : `₹${p.discount_value} off`})
                  </span>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => togglePromo(p)}
                      className={cn(
                        "rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        p.is_active ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700"
                      )}
                    >
                      {p.is_active ? "Active" : "Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePromo(p.id)}
                      className="rounded-md p-1.5 text-maroon-700 hover:bg-maroon-100"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Coupons */}
      <section className="space-y-4 border-t border-cream-300 pt-8">
        <h2 className="font-serif text-3xl font-semibold text-maroon-900">
          Discount Coupons
        </h2>
        {canEdit && (
          <form onSubmit={createCoupon} className="grid grid-cols-1 gap-3 rounded-xl border border-cream-300 bg-cream-50 p-5 md:grid-cols-6">
            <input
              required
              placeholder="CODE (e.g. WELCOME100)"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 font-mono text-sm uppercase"
            />
            <select
              value={couponType}
              onChange={(e) => setCouponType(e.target.value as "percentage" | "fixed")}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            >
              <option value="fixed">₹ Fixed</option>
              <option value="percentage">% Off</option>
            </select>
            <input
              required
              type="number"
              min={0}
              value={couponValue}
              onChange={(e) => setCouponValue(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <input
              type="number"
              min={0}
              placeholder="Min order ₹"
              value={couponMin}
              onChange={(e) => setCouponMin(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <input
              type="date"
              aria-label="Coupon expiry"
              value={couponEnds}
              onChange={(e) => setCouponEnds(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-full bg-maroon-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-cream-50 hover:bg-maroon-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Coupon
            </button>
          </form>
        )}

        <div className="space-y-2.5">
          {coupons.length === 0 ? (
            <p className="text-sm text-ink-muted">No coupon codes created yet.</p>
          ) : (
            coupons.map((c) => (
              <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-sm">
                <div>
                  <code className="rounded bg-cream-200 px-2 py-0.5 font-mono text-xs font-semibold text-maroon-900">
                    {c.code}
                  </code>{" "}
                  <span className="ml-2 text-xs text-ink-muted">
                    {c.discount_type === "percentage" ? `${c.discount_value}% off` : `₹${c.discount_value} off`} · min ₹{c.min_order_inr}
                  </span>
                </div>
                {canEdit && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleCoupon(c)}
                      className={cn(
                        "rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        c.is_active ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700"
                      )}
                    >
                      {c.is_active ? "Active" : "Inactive"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteCoupon(c.id)}
                      className="rounded-md p-1.5 text-maroon-700 hover:bg-maroon-100"
                      aria-label={`Delete ${c.code}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>

      {/* Homepage Banners */}
      <section className="space-y-4 border-t border-cream-300 pt-8">
        <h2 className="font-serif text-3xl font-semibold text-maroon-900">
          Homepage Promotional Banners
        </h2>
        {canEdit && (
          <form onSubmit={createBanner} className="grid grid-cols-1 gap-3 rounded-xl border border-cream-300 bg-cream-50 p-5 md:grid-cols-2">
            <input
              required
              placeholder="Banner headline"
              value={bannerTitle}
              onChange={(e) => setBannerTitle(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <input
              placeholder="Link (e.g. /menu)"
              value={bannerCtaHref}
              onChange={(e) => setBannerCtaHref(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
            />
            <input
              placeholder="Short supporting subtitle"
              value={bannerSubtitle}
              onChange={(e) => setBannerSubtitle(e.target.value)}
              className="rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm md:col-span-2"
            />
            <div className="flex gap-2 md:col-span-2">
              <input
                placeholder="Banner image URL or upload to promo-banners bucket"
                value={bannerImageUrl}
                onChange={(e) => setBannerImageUrl(e.target.value)}
                className="min-w-0 flex-1 rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm"
              />
              <label className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border border-maroon-800/35 bg-cream-100 px-3 py-2 text-xs font-semibold text-maroon-900 hover:bg-cream-200">
                {uploadingBanner ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                Upload
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadBannerImage}
                  className="sr-only"
                />
              </label>
              <button
                type="submit"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-maroon-900 px-5 py-2 text-xs font-semibold uppercase tracking-[0.12em] text-cream-50 hover:bg-maroon-800"
              >
                Save Banner
              </button>
            </div>
          </form>
        )}

        <div className="space-y-2.5">
          {banners.length === 0 ? (
            <p className="text-sm text-ink-muted">No homepage banners added yet.</p>
          ) : (
            banners.map((b) => (
              <div key={b.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-cream-300 bg-cream-50 px-4 py-3 text-sm">
                <div>
                  <span className="font-semibold text-maroon-900">{b.title}</span>
                  {b.subtitle && <p className="text-xs text-ink-muted">{b.subtitle}</p>}
                </div>
                {canEdit && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleBanner(b)}
                      className={cn(
                        "rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.12em]",
                        b.is_active ? "bg-emerald-100 text-emerald-900" : "bg-stone-200 text-stone-700"
                      )}
                    >
                      {b.is_active ? "Active" : "Hidden"}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteBanner(b.id)}
                      className="rounded-md p-1.5 text-maroon-700 hover:bg-maroon-100"
                      aria-label={`Delete ${b.title}`}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
