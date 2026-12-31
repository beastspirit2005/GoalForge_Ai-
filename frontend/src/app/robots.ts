import type { MetadataRoute } from "next"

export default function robots(): MetadataRoute.Robots {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000"
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/about", "/contact", "/support", "/security", "/privacy", "/terms", "/login", "/signup"],
      disallow: ["/employee/", "/manager/", "/admin/", "/settings/"],
    },
    sitemap: `${siteUrl}/sitemap.xml`,
  }
}
