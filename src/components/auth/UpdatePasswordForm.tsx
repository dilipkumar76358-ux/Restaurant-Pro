"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function UpdatePasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (password.length < 8) {
      setError("New password must be at least 8 characters long.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });

      if (updateError) {
        setError(updateError.message);
        return;
      }

      setSuccess("Password updated successfully. Redirecting to your account...");
      setPassword("");
      setConfirmPassword("");
      setTimeout(() => {
        router.push("/account");
        router.refresh();
      }, 1200);
    } catch {
      setError("Network error while updating password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-gold-400/40 bg-cream-50 p-6 shadow-md sm:p-8">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-serif text-3xl font-semibold text-maroon-900">
          Choose New Password
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Enter a strong password (minimum 8 characters) for your account.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-maroon-600/40 bg-maroon-100 px-4 py-3 text-xs font-medium text-maroon-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-maroon-700" aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <p>{success}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="new-password"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
          >
            New Password
          </label>
          <input
            id="new-password"
            type="password"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            placeholder="Minimum 8 characters"
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
          />
        </div>

        <div>
          <label
            htmlFor="confirm-new-password"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
          >
            Confirm New Password
          </label>
          <input
            id="confirm-new-password"
            type="password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={loading}
            placeholder="Re-enter new password"
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 transition-colors hover:bg-maroon-800 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Update Password
        </button>
      </form>
    </div>
  );
}
