/**
 * Safe Supabase environment helpers.
 * Only NEXT_PUBLIC_ variables are read here so secrets never leak to the browser.
 */
export function getSupabasePublicEnv(): {
  url: string;
  anonKey: string;
} | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!url || !anonKey) {
    return null;
  }

  // Basic guard against placeholder strings
  if (!url.startsWith("https://") && !url.startsWith("http://")) {
    return null;
  }

  return { url, anonKey };
}

export function isSupabaseConfigured(): boolean {
  return getSupabasePublicEnv() !== null;
}

export function getDefaultRestaurantSlug(): string {
  return (
    process.env.NEXT_PUBLIC_DEFAULT_RESTAURANT_SLUG?.trim() ||
    "pista-house-kurnool"
  );
}
