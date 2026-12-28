import type { MetadataRoute } from "next";
import { projects } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/projects", "/board", "/contact", "/privacy", ...projects.map((p) => `/projects/${p.slug}`)].map((p) => ({ url: SITE_URL + p }));
}
