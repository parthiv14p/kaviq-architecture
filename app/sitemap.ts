import type { MetadataRoute } from "next";
import { projects } from "@/lib/content";
const site = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kaviqarchitecture.vercel.app";
export default function sitemap(): MetadataRoute.Sitemap { return ["", "/projects", "/board", "/contact", "/privacy", ...projects.map((p) => `/projects/${p.slug}`)].map((p) => ({ url: site + p })); }
