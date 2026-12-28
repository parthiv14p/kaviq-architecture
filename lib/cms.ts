import { createClient } from "@supabase/supabase-js";
import { projects as staticProjects, type Project } from "./content";

export type CmsSource = "sanity" | "supabase" | "static";

type SanityProjectRow = {
  slug?: { current?: string } | string;
  title?: string;
  type?: string;
  location?: string;
  year?: string;
  area?: string;
  status?: string;
  line?: string;
  intro?: string;
  concept?: string;
  process?: string;
  materials?: { name: string; note: string; tone: string }[];
  planNote?: string;
  sectionNote?: string;
  alts?: { hero?: string; second?: string };
  images?: {
    hero?: string;
    heroInk?: string;
    alt?: string;
    plan?: string;
    sec?: string;
  };
  compare?: {
    beforeLabel?: string;
    afterLabel?: string;
    beforeImg?: string;
    afterImg?: string;
  };
};

type SupabaseProjectRow = {
  slug: string;
  title: string;
  type: string;
  location: string;
  year: string;
  area: string;
  status: string;
  line: string;
  intro: string;
  concept: string;
  process: string;
  materials: { name: string; note: string; tone: string }[];
  plan_note: string;
  section_note: string;
  alts: { hero?: string; second?: string };
  images?: {
    hero?: string;
    heroInk?: string;
    alt?: string;
    plan?: string;
    sec?: string;
  } | null;
  compare?: {
    beforeLabel?: string;
    afterLabel?: string;
    beforeImg?: string;
    afterImg?: string;
  } | null;
};

/** Normalizes CMS-supplied rows while filling safe defaults for image/alt fields. */
function mapCmsProject(raw: {
  slug: string;
  title: string;
  type: string;
  location: string;
  year: string;
  area: string;
  status: string;
  line: string;
  intro: string;
  concept: string;
  process: string;
  materials?: { name: string; note: string; tone: string }[];
  planNote?: string;
  sectionNote?: string;
  alts?: { hero?: string; second?: string };
  images?: Project["images"];
  compare?: Project["compare"];
}): Project {
  return {
    slug: raw.slug,
    title: raw.title,
    type: raw.type || "Residential",
    location: raw.location || "Studio Commission",
    year: raw.year || String(new Date().getFullYear()),
    area: raw.area || "320 m²",
    status: raw.status || "Built Work",
    line: raw.line,
    intro: raw.intro || raw.line,
    concept: raw.concept || raw.intro || raw.line,
    process: raw.process || raw.concept || raw.line,
    materials: raw.materials?.length
      ? raw.materials
      : [
          { name: "Architectural concrete", note: "Primary frame", tone: "#b9b2a6" },
          { name: "Natural timber", note: "Interior joinery", tone: "#a98a63" },
          { name: "Clear glazing", note: "Daylight elevation", tone: "#9aa3a0" },
        ],
    planNote: raw.planNote || "Primary living spaces arranged around natural daylight and cross-ventilation.",
    sectionNote: raw.sectionNote || "Section cut highlights height relationships and solar shading depth.",
    alts: {
      hero: raw.alts?.hero || `${raw.title} exterior architectural view`,
      second: raw.alts?.second || `${raw.title} interior detail view`,
    },
    images: raw.images,
    compare: raw.compare,
  };
}

async function fetchFromSanity(): Promise<Project[] | null> {
  const projectId = process.env.NEXT_PUBLIC_SANITY_PROJECT_ID;
  if (!projectId) return null;
  const dataset = process.env.NEXT_PUBLIC_SANITY_DATASET || "production";
  const query = encodeURIComponent(
    `*[_type == "project"] | order(orderRank asc, year desc) {
      "slug": slug.current, title, type, location, year, area, status, line, intro, concept, process,
      materials, planNote, sectionNote, alts,
      "images": {
        "hero": heroImage.asset->url,
        "heroInk": heroInkImage.asset->url,
        "alt": secondaryImage.asset->url,
        "plan": planImage.asset->url,
        "sec": sectionImage.asset->url
      },
      compare
    }`
  );
  try {
    const res = await fetch(`https://${projectId}.apicdn.sanity.io/v2023-08-01/data/query/${dataset}?query=${query}`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { result?: SanityProjectRow[] };
    if (!Array.isArray(json.result) || json.result.length === 0) return null;
    return json.result
      .map((row) => {
        const slug = typeof row.slug === "string" ? row.slug : row.slug?.current;
        if (!slug || !row.title || !row.line) return null;
        return mapCmsProject({ ...row, slug, title: row.title, line: row.line } as Parameters<typeof mapCmsProject>[0]);
      })
      .filter((x): x is Project => Boolean(x));
  } catch {
    return null;
  }
}

async function fetchFromSupabase(): Promise<Project[] | null> {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  try {
    const client = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await client
      .from("projects")
      .select("slug, title, type, location, year, area, status, line, intro, concept, process, materials, plan_note, section_note, alts, images, compare")
      .eq("published", true)
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });
    if (error || !data || data.length === 0) return null;
    return (data as SupabaseProjectRow[]).map((row) =>
      mapCmsProject({
        slug: row.slug,
        title: row.title,
        type: row.type,
        location: row.location,
        year: row.year,
        area: row.area,
        status: row.status,
        line: row.line,
        intro: row.intro,
        concept: row.concept,
        process: row.process,
        materials: row.materials,
        planNote: row.plan_note,
        sectionNote: row.section_note,
        alts: row.alts,
        images: row.images ?? undefined,
        compare: row.compare ?? undefined,
      })
    );
  } catch {
    return null;
  }
}

function mergeWithStatic(cmsRows: Project[] | null): Project[] {
  if (!cmsRows || cmsRows.length === 0) return staticProjects;
  const seen = new Set(cmsRows.map((p) => p.slug));
  return [...cmsRows, ...staticProjects.filter((p) => !seen.has(p.slug))];
}

/**
 * Loads portfolio projects from Sanity CMS -> Supabase CMS -> static codebase fallback.
 */
export async function getProjects(): Promise<{ items: Project[]; source: CmsSource }> {
  const sanity = await fetchFromSanity();
  if (sanity && sanity.length > 0) return { items: mergeWithStatic(sanity), source: "sanity" };

  const supa = await fetchFromSupabase();
  if (supa && supa.length > 0) return { items: mergeWithStatic(supa), source: "supabase" };

  return { items: staticProjects, source: "static" };
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const { items } = await getProjects();
  return items.find((p) => p.slug === slug) ?? null;
}

export function getIntegrationReadiness() {
  return {
    siteUrlConfigured: Boolean(process.env.NEXT_PUBLIC_SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL),
    supabaseConnected: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
    resendConnected: Boolean(process.env.RESEND_API_KEY && process.env.ENQUIRY_FROM && process.env.ENQUIRY_TO),
    webhookConnected: Boolean(process.env.ENQUIRY_WEBHOOK_URL),
    sanityConnected: Boolean(process.env.NEXT_PUBLIC_SANITY_PROJECT_ID),
    analyticsEnabled: true,
    ga4Connected: Boolean(process.env.NEXT_PUBLIC_GA_ID),
    adminProtected: Boolean(process.env.ADMIN_SECRET),
  };
}
