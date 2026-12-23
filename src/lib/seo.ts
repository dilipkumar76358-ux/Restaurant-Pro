export function getSiteBaseUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw && (raw.startsWith("https://") || raw.startsWith("http://"))) {
    return raw.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}

export function buildRestaurantJsonLd(params: {
  name: string;
  description: string;
  phone: string;
  addressLines: string[];
}): Record<string, unknown> {
  const siteUrl = getSiteBaseUrl();
  const streetAddress = params.addressLines[0] ?? "Main Road, Near Raj Vihar";

  return {
    "@context": "https://schema.org",
    "@type": "Restaurant",
    name: params.name,
    description: params.description,
    url: siteUrl,
    telephone: params.phone,
    servesCuisine: ["Hyderabadi", "Indian", "Biryani", "Kebabs"],
    priceRange: "₹₹",
    acceptsReservations: true,
    hasMenu: `${siteUrl}/menu`,
    address: {
      "@type": "PostalAddress",
      streetAddress,
      addressLocality: "Kurnool",
      addressRegion: "Andhra Pradesh",
      postalCode: "518001",
      addressCountry: "IN",
    },
  };
}
