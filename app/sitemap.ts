import type { MetadataRoute } from "next";
import { projects } from "@/lib/content";
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/contact", "/privacy", ...projects.map((p) => `/projects/${p.slug}`)].map((p) => ({ url: site + p })); }
