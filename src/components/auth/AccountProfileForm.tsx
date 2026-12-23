"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, AlertCircle, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import type { ProfileRecord } from "@/types/database";

export function AccountProfileForm({ profile }: { profile: ProfileRecord }) {
  const [fullName, setFullName] = useState(profile.full_name);
  const [phone, setPhone] = useState(profile.phone);
  const [defaultAddress, setDefaultAddress] = useState(profile.default_address);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setError(null);

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }

    setSaving(true);
    try {
      // Only updates safe profile fields; is_super_admin is locked by DB trigger & RLS.
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: fullName.trim(),
          phone: phone.trim(),
          default_address: defaultAddress.trim(),
        })
        .eq("id", profile.id);

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setMessage("Profile saved successfully.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4">
      {message && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-lg border border-maroon-600/40 bg-maroon-100 px-3.5 py-2.5 text-xs font-medium text-maroon-900">
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      )}

      <div>
        <label htmlFor="profile-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
          Full Name
        </label>
        <input
          id="profile-name"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
        />
      </div>

      <div>
        <label htmlFor="profile-phone" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
          Mobile Number
        </label>
        <input
          id="profile-phone"
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="10-digit Indian mobile"
          className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
        />
      </div>

      <div>
        <label htmlFor="profile-address" className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900">
          Default Delivery Address
        </label>
        <textarea
          id="profile-address"
          rows={3}
          value={defaultAddress}
          onChange={(e) => setDefaultAddress(e.target.value)}
          placeholder="House no., street, landmark, Kurnool area & PIN"
          className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
        />
      </div>

      <button
        type="submit"
        disabled={saving}
        className="inline-flex items-center gap-2 rounded-full bg-maroon-900 px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.14em] text-cream-50 transition-colors hover:bg-maroon-800 disabled:opacity-60"
      >
        {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        Save Profile
      </button>
    </form>
  );
}
