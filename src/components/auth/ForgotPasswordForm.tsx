"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, KeyRound, Loader2 } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export function ForgotPasswordForm({
  supabaseConfigured,
}: {
  supabaseConfigured: boolean;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!supabaseConfigured) {
      setError("Supabase credentials are not configured in .env.local.");
      return;
    }

    const trimmed = email.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client unavailable.");
      return;
    }

    setLoading(true);
    try {
      const checkRes = await fetch("/api/auth/check-reset-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: trimmed }),
      });

      if (checkRes.status === 429) {
        const rateData = (await checkRes.json()) as { error?: string };
        setError(rateData.error ?? "Too many requests. Please wait a moment.");
        return;
      }

      if (checkRes.ok) {
        const checkData = (await checkRes.json()) as { exists: boolean | null };
        if (checkData.exists === false) {
          setError("No account exists with this mail ID.");
          return;
        }
      }

      const { error: resetError } = await supabase.auth.resetPasswordForEmail(
        trimmed,
        {
          redirectTo: `${window.location.origin}/auth/callback?next=/account/reset-password`,
        }
      );

      if (resetError) {
        setError(resetError.message);
        return;
      }

      setSuccess("A password reset link has been sent to your email address.");
      setEmail("");
    } catch {
      setError("Network error while requesting password reset.");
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
          Reset Password
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          Enter your registered email to receive a password reset link.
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
            htmlFor="reset-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
          >
            Email Address
          </label>
          <input
            id="reset-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!supabaseConfigured || loading}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35 disabled:opacity-60"
          />
        </div>

        <button
          type="submit"
          disabled={!supabaseConfigured || loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 transition-colors hover:bg-maroon-800 disabled:opacity-60"
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          Send Reset Link
        </button>
      </form>

      <p className="mt-6 border-t border-cream-200 pt-4 text-center text-xs text-ink-muted">
        Remembered your password?{" "}
        <Link href="/login" className="font-semibold text-maroon-900 hover:underline">
          Back to Sign In
        </Link>
      </p>
    </div>
  );
}
