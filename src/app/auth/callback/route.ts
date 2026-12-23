import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function safeNextPath(raw: string | null): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) {
    return "/account";
  }
  return raw;
}

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = safeNextPath(searchParams.get("next"));
  const authError = searchParams.get("error");
  const authErrorDesc = searchParams.get("error_description");

  if (authError) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("next", next);
    loginUrl.searchParams.set(
      "error",
      authErrorDesc?.trim() || "Authentication or reset link is invalid or has expired."
    );
    return NextResponse.redirect(loginUrl);
  }

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (error) {
        const loginUrl = new URL("/login", origin);
        loginUrl.searchParams.set("next", next);
        loginUrl.searchParams.set(
          "error",
          "Verification or password reset link is invalid or has expired. Please request a new one."
        );
        return NextResponse.redirect(loginUrl);
      }
    }
  }

  return NextResponse.redirect(`${origin}${next}`);
}
