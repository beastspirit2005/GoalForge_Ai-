import type { MetadataRoute } from "next"

const PUBLIC_PATHS = [
  "",
  "/about",
  "/contact",
  "/support",
  "/security",
  "/privacy",
  "/terms",
  "/login",
  "/signup",
]

export default function sitemap(): MetadataRoute.Sitemap {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "http://localhost:3000"
  const lastModified = new Date()

  return PUBLIC_PATHS.map((path) => ({
    url: `${siteUrl}${path}`,
    lastModified,
    changeFrequency: path === "" ? "weekly" : "monthly",
    priority: path === "" ? 1.0 : 0.6,
  }))
}
