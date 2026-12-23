import type { MetadataRoute } from "next";
import { getSiteBaseUrl } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteBaseUrl();

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/menu", "/order-online", "/reservations"],
        disallow: [
          "/admin",
          "/super-admin",
          "/account",
          "/orders",
          "/cart",
          "/checkout",
          "/api/",
          "/auth/",
        ],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
