"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Loader2, Lock } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

interface AuthFormProps {
  mode: "login" | "register";
  supabaseConfigured: boolean;
  redirectTo?: string;
  initialError?: string;
}

function getSafeRedirect(target?: string): string {
  if (!target || !target.startsWith("/") || target.startsWith("//")) {
    return "/account";
  }
  return target;
}

export function AuthForm({
  mode,
  supabaseConfigured,
  redirectTo,
  initialError,
}: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);

    if (!supabaseConfigured) {
      setError("Supabase credentials are not configured in .env.local yet.");
      return;
    }

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (isRegister) {
      if (fullName.trim().length < 2) {
        setError("Please enter your full name.");
        return;
      }
      if (password.length < 8) {
        setError("Password must be at least 8 characters long.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    } else if (!password) {
      setError("Please enter your password.");
      return;
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase client could not be initialized.");
      return;
    }

    setLoading(true);

    try {
      if (isRegister) {
        // Customer-only signup. Role/is_super_admin is never passed from the browser
        // and is enforced by the PostgreSQL on_auth_user_created trigger.
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: trimmedEmail,
          password,
          options: {
            data: { full_name: fullName.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback?next=/account`,
          },
        });

        if (signUpError) {
          setError(signUpError.message);
          return;
        }

        // Supabase returns an empty identities array (with no error) when
        // signing up with an email that is already registered.
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          setError(
            "An account with this email already exists. Please sign in instead, or use Forgot password if needed."
          );
          return;
        }

        if (data.session) {
          router.push(getSafeRedirect(redirectTo));
          router.refresh();
          return;
        }

        setSuccess(
          "Account created. Please check your email inbox to confirm your address before signing in."
        );
        setPassword("");
        setConfirmPassword("");
      } else {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: trimmedEmail,
          password,
        });

        if (signInError) {
          setError(signInError.message);
          return;
        }

        router.push(getSafeRedirect(redirectTo));
        router.refresh();
      }
    } catch {
      setError("Unexpected authentication error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-gold-400/40 bg-cream-50 p-6 shadow-md sm:p-8">
      <div className="text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-maroon-900 text-gold-300">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-serif text-3xl font-semibold text-maroon-900">
          {isRegister ? "Create Customer Account" : "Sign In"}
        </h2>
        <p className="mt-1.5 text-sm text-ink-muted">
          {isRegister
            ? "Public registration creates a standard customer account only."
            : "Access your account or authorized restaurant workspace."}
        </p>
      </div>

      {!supabaseConfigured && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-gold-400/50 bg-maroon-900 px-4 py-3 text-xs leading-relaxed text-cream-100"
        >
          <strong className="font-semibold text-gold-300">
            Setup Required:
          </strong>{" "}
          Add <code className="font-mono text-gold-200">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
          and <code className="font-mono text-gold-200">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
          to <code className="font-mono text-gold-200">.env.local</code> (see{" "}
          <code className="font-mono text-gold-200">SUPABASE_SETUP.md</code>).
        </div>
      )}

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
        {isRegister && (
          <div>
            <label
              htmlFor="auth-full-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Full Name
            </label>
            <input
              id="auth-full-name"
              type="text"
              autoComplete="name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              disabled={!supabaseConfigured || loading}
              placeholder="e.g. Priya Sharma"
              className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="auth-email"
            className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
          >
            Email Address
          </label>
          <input
            id="auth-email"
            type="email"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!supabaseConfigured || loading}
            placeholder="you@example.com"
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <label
              htmlFor="auth-password"
              className="block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Password
            </label>
            {!isRegister && (
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-maroon-800 hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <input
            id="auth-password"
            type="password"
            autoComplete={isRegister ? "new-password" : "current-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={!supabaseConfigured || loading}
            placeholder={isRegister ? "Minimum 8 characters" : "Enter password"}
            className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35 disabled:cursor-not-allowed disabled:opacity-60"
          />
        </div>

        {isRegister && (
          <div>
            <label
              htmlFor="auth-confirm-password"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-[0.12em] text-maroon-900"
            >
              Confirm Password
            </label>
            <input
              id="auth-confirm-password"
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              disabled={!supabaseConfigured || loading}
              placeholder="Re-enter password"
              className="w-full rounded-lg border border-cream-300 bg-cream-100/75 px-3.5 py-2.5 text-sm text-ink focus:border-gold-500 focus:bg-cream-50 focus:outline-none focus:ring-2 focus:ring-gold-400/35 disabled:cursor-not-allowed disabled:opacity-60"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={!supabaseConfigured || loading}
          className={cn(
            "inline-flex w-full items-center justify-center gap-2 rounded-full bg-maroon-900 px-6 py-3 text-xs font-semibold uppercase tracking-[0.15em] text-cream-50 transition-colors hover:bg-maroon-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold-500",
            (!supabaseConfigured || loading) && "cursor-not-allowed opacity-60"
          )}
        >
          {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          {isRegister ? "Create Account" : "Sign In"}
        </button>
      </form>

      <p className="mt-6 border-t border-cream-200 pt-4 text-center text-xs text-ink-muted">
        {isRegister ? (
          <>
            Already have an account?{" "}
            <Link href="/login" className="font-semibold text-maroon-900 hover:underline">
              Sign In
            </Link>
          </>
        ) : (
          <>
            New here?{" "}
            <Link href="/register" className="font-semibold text-maroon-900 hover:underline">
              Create Customer Account
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
