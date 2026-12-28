import { timingSafeEqual } from "crypto";
import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import * as z from "zod";
import { getIntegrationReadiness, getProjects } from "@/lib/cms";

export const runtime = "nodejs";

const projectPayloadSchema = z.object({
  slug: z.string().trim().min(2).max(60).regex(/^[a-z0-9-]+$/, "Use lowercase letters, numbers, and hyphens only."),
  title: z.string().trim().min(2).max(120),
  type: z.string().trim().min(2).max(40),
  location: z.string().trim().min(2).max(120),
  year: z.string().trim().min(2).max(16),
  area: z.string().trim().min(1).max(40),
  status: z.string().trim().min(2).max(60),
  line: z.string().trim().min(10).max(280),
  intro: z.string().trim().min(10).max(2000),
  concept: z.string().trim().max(2000).optional().default(""),
  process: z.string().trim().max(2000).optional().default(""),
  planNote: z.string().trim().max(400).optional().default(""),
  sectionNote: z.string().trim().max(400).optional().default(""),
  heroImage: z.string().trim().max(500).optional().default("courtyard-hero"),
  beforeLabel: z.string().trim().max(80).optional().default("Architectural Line Study"),
  afterLabel: z.string().trim().max(80).optional().default("Built / Photoreal Finish"),
});

function verifySecret(provided: string | null, expected: string): boolean {
  if (!provided) return false;
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function GET() {
  const { items, source } = await getProjects();
  return NextResponse.json(
    { source, count: items.length, projects: items, readiness: getIntegrationReadiness() },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  const adminSecret = process.env.ADMIN_SECRET;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!adminSecret) {
    return NextResponse.json(
      { message: "Set ADMIN_SECRET and Supabase credentials in Vercel Environment Variables to publish CMS updates live from /admin." },
      { status: 503 }
    );
  }
  if (!verifySecret(req.headers.get("x-admin-secret"), adminSecret)) {
    return NextResponse.json({ message: "Invalid admin passcode." }, { status: 401 });
  }
  if (!url || !key) {
    return NextResponse.json({ message: "Supabase credentials are not configured yet." }, { status: 503 });
  }

  const parsed = projectPayloadSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: parsed.error.issues[0]?.message || "Invalid project fields." }, { status: 422 });
  }

  const p = parsed.data;
  const client = createClient(url, key, { auth: { persistSession: false } });
  const { error } = await client.from("projects").upsert(
    {
      slug: p.slug,
      title: p.title,
      type: p.type,
      location: p.location,
      year: p.year,
      area: p.area,
      status: p.status,
      line: p.line,
      intro: p.intro,
      concept: p.concept || p.intro,
      process: p.process || p.concept || p.intro,
      plan_note: p.planNote || "Primary daylight axis and spatial circulation.",
      section_note: p.sectionNote || "Section cut resolving ceiling volume and roof overhang.",
      materials: [
        { name: "Architectural concrete", note: "Primary structure", tone: "#b9b2a6" },
        { name: "Natural timber", note: "Joinery and ceilings", tone: "#a98a63" },
        { name: "Clear glass", note: "Full-height glazing", tone: "#9aa3a0" },
      ],
      alts: {
        hero: `${p.title} exterior architectural study`,
        second: `${p.title} interior architectural detail`,
      },
      images: p.heroImage ? { hero: p.heroImage } : null,
      compare: { beforeLabel: p.beforeLabel, afterLabel: p.afterLabel },
      published: true,
    },
    { onConflict: "slug" }
  );

  if (error) {
    console.error("cms upsert error", error.code);
    return NextResponse.json({ message: "Database rejected the project. Ensure migration 0002_projects_cms.sql has been applied." }, { status: 502 });
  }

  return NextResponse.json({ ok: true, slug: p.slug }, { status: 201 });
}
