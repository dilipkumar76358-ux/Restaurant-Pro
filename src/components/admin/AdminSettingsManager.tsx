"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import type { RestaurantSettingsRecord } from "@/types/database";

interface AdminSettingsManagerProps {
  restaurantId: string;
  initialSettings: RestaurantSettingsRecord | null;
  canEditSettings: boolean;
}

export function AdminSettingsManager({
  restaurantId,
  initialSettings,
  canEditSettings,
}: AdminSettingsManagerProps) {
  const [displayName, setDisplayName] = useState(initialSettings?.display_name ?? "Pista House");
  const [tagline, setTagline] = useState(initialSettings?.tagline ?? "");
  const [phone, setPhone] = useState(initialSettings?.phone ?? "");
  const [email, setEmail] = useState(initialSettings?.email ?? "");
  const [address1, setAddress1] = useState(initialSettings?.address_line_1 ?? "");
  const [address2, setAddress2] = useState(initialSettings?.address_line_2 ?? "");
  const [deliveryEnabled, setDeliveryEnabled] = useState(initialSettings?.delivery_enabled ?? true);
  const [takeawayEnabled, setTakeawayEnabled] = useState(initialSettings?.takeaway_enabled ?? true);
  const [deliveryFee, setDeliveryFee] = useState(String(initialSettings?.delivery_fee_inr ?? 40));
  const [minOrder, setMinOrder] = useState(String(initialSettings?.min_order_inr ?? 0));
  const [prepMinutes, setPrepMinutes] = useState(String(initialSettings?.estimated_prep_minutes ?? 30));
  const [codEnabled, setCodEnabled] = useState(initialSettings?.cod_enabled ?? true);
  const [deliveryAreasNote, setDeliveryAreasNote] = useState(initialSettings?.delivery_areas_note ?? "");
  const [zomatoUrl, setZomatoUrl] = useState(initialSettings?.zomato_url ?? "");
  const [swiggyUrl, setSwiggyUrl] = useState(initialSettings?.swiggy_url ?? "");
  const [instagramUrl, setInstagramUrl] = useState(initialSettings?.instagram_url ?? "");
  const [facebookUrl, setFacebookUrl] = useState(initialSettings?.facebook_url ?? "");
  const [announcementText, setAnnouncementText] = useState(initialSettings?.announcement_text ?? "");
  const [announcementActive, setAnnouncementActive] = useState(initialSettings?.announcement_active ?? false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurant_id: restaurantId,
          display_name: displayName,
          tagline,
          phone,
          email,
          address_line_1: address1,
          address_line_2: address2,
          delivery_enabled: deliveryEnabled,
          takeaway_enabled: takeawayEnabled,
          delivery_fee_inr: Number(deliveryFee),
          min_order_inr: Number(minOrder),
          estimated_prep_minutes: Number(prepMinutes),
          cod_enabled: codEnabled,
          delivery_areas_note: deliveryAreasNote,
          zomato_url: zomatoUrl,
          swiggy_url: swiggyUrl,
          instagram_url: instagramUrl,
          facebook_url: facebookUrl,
          announcement_text: announcementText,
          announcement_active: announcementActive,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice({ type: "err", text: data.error ?? "Failed to update settings." });
        return;
      }
      setNotice({ type: "ok", text: "Restaurant settings saved and live storefront revalidated." });
    } catch {
      setNotice({ type: "err", text: "Network error while saving settings." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border border-cream-300 bg-cream-50 p-6 shadow-sm sm:p-8">
      <div>
        <h2 className="font-serif text-3xl font-semibold text-maroon-900">
          Restaurant Settings
        </h2>
        <p className="text-xs text-ink-muted">
          Restricted to Restaurant Admin and Platform Super Admin roles.
        </p>
      </div>

      {notice && (
        <div
          role={notice.type === "err" ? "alert" : "status"}
          className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-medium ${
            notice.type === "ok"
              ? "border-emerald-300 bg-emerald-50 text-emerald-900"
              : "border-maroon-600/40 bg-maroon-100 text-maroon-900"
          }`}
        >
          {notice.type === "ok" ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          )}
          {notice.text}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Restaurant Name
          </label>
          <input
            disabled={!canEditSettings}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Tagline
          </label>
          <input
            disabled={!canEditSettings}
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Contact Phone
          </label>
          <input
            disabled={!canEditSettings}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Contact Email
          </label>
          <input
            disabled={!canEditSettings}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Address Line 1
          </label>
          <input
            disabled={!canEditSettings}
            value={address1}
            onChange={(e) => setAddress1(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Address Line 2
          </label>
          <input
            disabled={!canEditSettings}
            value={address2}
            onChange={(e) => setAddress2(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Delivery Fee (INR)
          </label>
          <input
            type="number"
            min={0}
            disabled={!canEditSettings}
            value={deliveryFee}
            onChange={(e) => setDeliveryFee(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div className="flex flex-wrap items-center gap-6 pt-5 text-sm font-medium text-maroon-900">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={deliveryEnabled}
              onChange={(e) => setDeliveryEnabled(e.target.checked)}
            />
            Delivery Enabled
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={takeawayEnabled}
              onChange={(e) => setTakeawayEnabled(e.target.checked)}
            />
            Takeaway Enabled
          </label>
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
            />
            Cash on Delivery Enabled
          </label>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Minimum Order (INR)
          </label>
          <input
            type="number"
            min={0}
            disabled={!canEditSettings}
            value={minOrder}
            onChange={(e) => setMinOrder(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Estimated Prep Time (Minutes)
          </label>
          <input
            type="number"
            min={5}
            max={180}
            disabled={!canEditSettings}
            value={prepMinutes}
            onChange={(e) => setPrepMinutes(e.target.value)}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Delivery Areas / Pincodes Note
          </label>
          <input
            disabled={!canEditSettings}
            value={deliveryAreasNote}
            onChange={(e) => setDeliveryAreasNote(e.target.value)}
            placeholder="e.g. Delivering across Kurnool 518001–518006 within 45 mins"
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Official Zomato URL (Optional, https://)
          </label>
          <input
            type="url"
            disabled={!canEditSettings}
            value={zomatoUrl}
            onChange={(e) => setZomatoUrl(e.target.value)}
            placeholder="https://www.zomato.com/..."
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Official Swiggy URL (Optional, https://)
          </label>
          <input
            type="url"
            disabled={!canEditSettings}
            value={swiggyUrl}
            onChange={(e) => setSwiggyUrl(e.target.value)}
            placeholder="https://www.swiggy.com/..."
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Instagram URL (Optional, https://)
          </label>
          <input
            type="url"
            disabled={!canEditSettings}
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            placeholder="https://instagram.com/..."
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Facebook URL (Optional, https://)
          </label>
          <input
            type="url"
            disabled={!canEditSettings}
            value={facebookUrl}
            onChange={(e) => setFacebookUrl(e.target.value)}
            placeholder="https://facebook.com/..."
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
        </div>
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-semibold uppercase tracking-[0.1em] text-maroon-900">
            Homepage Announcement Bar
          </label>
          <input
            disabled={!canEditSettings}
            value={announcementText}
            onChange={(e) => setAnnouncementText(e.target.value)}
            placeholder="e.g. Festive family packs open for weekend preview."
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3 py-2 text-sm disabled:opacity-60"
          />
          <label className="mt-2 inline-flex items-center gap-2 text-xs font-medium text-maroon-900">
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={announcementActive}
              onChange={(e) => setAnnouncementActive(e.target.checked)}
            />
            Display announcement bar on homepage
          </label>
        </div>
      </div>

      {canEditSettings && (
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 hover:bg-maroon-800 disabled:opacity-60"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
          Save Settings
        </button>
      )}
    </form>
  );
}
