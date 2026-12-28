"use client";
import { useEffect, useState, type FormEvent } from "react";
import { readTrackedEvents, type TelemetryEvent } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";
import type { CmsSource } from "@/lib/cms";
import type { Project } from "@/lib/content";
import { Footer } from "./Footer";
import { Lines } from "./Reveal";
import { A } from "./Shell";

type Readiness = {
  siteUrlConfigured: boolean;
  supabaseConnected: boolean;
  resendConnected: boolean;
  webhookConnected: boolean;
  sanityConnected: boolean;
  analyticsEnabled: boolean;
  ga4Connected: boolean;
  adminProtected: boolean;
};

const EMPTY_FORM = {
  slug: "",
  title: "",
  type: "Residential",
  location: "",
  year: String(new Date().getFullYear()),
  area: "360 m²",
  status: "Built Commission",
  line: "",
  intro: "",
  heroImage: "courtyard-hero",
  beforeLabel: "Architectural Line Study",
  afterLabel: "Built Photography",
};

export function AdminStudio({
  initialProjects,
  source,
  readiness,
}: {
  initialProjects: Project[];
  source: CmsSource;
  readiness: Readiness;
}) {
  const [projectsList, setProjectsList] = useState(initialProjects);
  const [form, setForm] = useState(EMPTY_FORM);
  const [secret, setSecret] = useState("");
  const [status, setStatus] = useState<{ ok?: boolean; msg: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [exported, setExported] = useState("");
  const [events, setEvents] = useState<TelemetryEvent[]>([]);

  useEffect(() => {
    setEvents(readTrackedEvents());
    const onEvt = () => setEvents(readTrackedEvents());
    window.addEventListener("kaviq-analytics", onEvt);
    return () => window.removeEventListener("kaviq-analytics", onEvt);
  }, []);

  const readinessRows = [
    { label: "Canonical Domain & OG Card", ok: readiness.siteUrlConfigured, env: "NEXT_PUBLIC_SITE_URL" },
    { label: "Vercel Audience Analytics", ok: readiness.analyticsEnabled, env: "@vercel/analytics (active)" },
    { label: "Google Analytics 4 Funnel", ok: readiness.ga4Connected, env: "NEXT_PUBLIC_GA_ID" },
    { label: "Supabase Enquiries & CMS DB", ok: readiness.supabaseConnected, env: "SUPABASE_URL + SERVICE_ROLE_KEY" },
    { label: "Resend Auto-Email Notification", ok: readiness.resendConnected, env: "RESEND_API_KEY + ENQUIRY_TO" },
    { label: "Zapier / Notion / Slack Webhook", ok: readiness.webhookConnected, env: "ENQUIRY_WEBHOOK_URL" },
    { label: "Sanity Headless CMS GROQ", ok: readiness.sanityConnected, env: "NEXT_PUBLIC_SANITY_PROJECT_ID" },
    { label: "Admin Write Passcode", ok: readiness.adminProtected, env: "ADMIN_SECRET" },
  ];

  async function publishToCms(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatus(null);
    const snippet = JSON.stringify(
      {
        slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        title: form.title,
        type: form.type,
        location: form.location,
        year: form.year,
        area: form.area,
        status: form.status,
        line: form.line,
        intro: form.intro,
        compare: { beforeLabel: form.beforeLabel, afterLabel: form.afterLabel },
      },
      null,
      2
    );
    setExported(snippet);

    try {
      const res = await fetch("/api/projects", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-admin-secret": secret,
        },
        body: JSON.stringify({
          ...form,
          slug: form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""),
        }),
      });
      const body = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; slug?: string };
      if (res.ok) {
        setStatus({ ok: true, msg: `Published "${form.title}" live to Supabase CMS (/projects/${body.slug}).` });
        const refreshed = await fetch("/api/projects").then((r) => r.json()).catch(() => null);
        if (refreshed?.projects) setProjectsList(refreshed.projects);
        setForm(EMPTY_FORM);
      } else {
        setStatus({
          ok: false,
          msg: body.message || "Preview JSON generated below — connect ADMIN_SECRET + Supabase to publish directly from this browser.",
        });
      }
    } catch {
      setStatus({ ok: false, msg: "Could not reach /api/projects. Preview JSON is ready below." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <section data-tone="ivory" className="gutter bg-ivory pb-[16svh] pt-[clamp(110px,18svh,190px)]">
        <div className="flex flex-wrap items-end justify-between gap-6 border-b border-char/20 pb-8">
          <div>
            <p className="font-mono text-[0.75rem] uppercase tracking-[0.09em] text-clay">
              {BRAND.shortName} Studio Control · CMS Source: {source.toUpperCase()}
            </p>
            <Lines as="h1" now className="mt-2 text-display">
              Studio CMS &amp; Readiness
            </Lines>
          </div>
          <div className="flex flex-wrap gap-3">
            <A href="/projects" className="btn btn-line">View Portfolio</A>
            <A href="/contact" className="btn">Test Lead Form</A>
          </div>
        </div>

        {/* Integration Readiness Grid */}
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {readinessRows.map((row) => (
            <div key={row.label} className="border border-char/15 bg-white p-4">
              <div className="flex items-center justify-between gap-2 font-mono text-[0.68rem] uppercase tracking-[0.08em]">
                <span className={row.ok ? "text-emerald-800" : "text-clay"}>
                  {row.ok ? "● Connected" : "○ Ready for Key"}
                </span>
              </div>
              <p className="mt-2 font-medium text-char">{row.label}</p>
              <p className="mt-1 font-mono text-[0.66rem] text-graphite">{row.env}</p>
            </div>
          ))}
        </div>

        <div className="mt-14 grid gap-12 lg:grid-cols-12">
          {/* Publish / Export Project Form */}
          <form onSubmit={publishToCms} className="grid gap-5 border border-char/20 bg-white p-6 sm:grid-cols-2 lg:col-span-7">
            <div className="sm:col-span-2">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-clay">Portfolio CMS</p>
              <h2 className="mt-1 text-heading">Add or update a built project</h2>
              <p className="mt-1 text-note text-graphite">
                Publishes directly to Supabase (`projects` table) when `ADMIN_SECRET` is configured, or exports valid JSON for `lib/content.ts`.
              </p>
            </div>

            <div>
              <label htmlFor="cms-title" className="mb-1.5 block text-note font-medium">Project Title</label>
              <input id="cms-title" required className="field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Monsoon Courtyard Villa" />
            </div>
            <div>
              <label htmlFor="cms-slug" className="mb-1.5 block text-note font-medium">URL Slug</label>
              <input id="cms-slug" className="field" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} placeholder="monsoon-courtyard-villa" />
            </div>
            <div>
              <label htmlFor="cms-type" className="mb-1.5 block text-note font-medium">Typology</label>
              <select id="cms-type" className="field" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                {["Residential", "Institutional", "Interior", "Hospitality"].map((t) => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="cms-loc" className="mb-1.5 block text-note font-medium">Location</label>
              <input id="cms-loc" required className="field" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Alibaug, India" />
            </div>
            <div>
              <label htmlFor="cms-area" className="mb-1.5 block text-note font-medium">Area</label>
              <input id="cms-area" required className="field" value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} />
            </div>
            <div>
              <label htmlFor="cms-year" className="mb-1.5 block text-note font-medium">Year</label>
              <input id="cms-year" required className="field" value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cms-line" className="mb-1.5 block text-note font-medium">Architectural Thesis Line</label>
              <input id="cms-line" required minLength={10} className="field" value={form.line} onChange={(e) => setForm({ ...form, line: e.target.value })} placeholder="Laterite walls fold around a rain court oriented toward sea breeze." />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="cms-intro" className="mb-1.5 block text-note font-medium">Case Study Overview</label>
              <textarea id="cms-intro" required minLength={10} rows={3} className="field" value={form.intro} onChange={(e) => setForm({ ...form, intro: e.target.value })} placeholder="Describe site strategy, orientation, daylighting, and primary material choice." />
            </div>
            <div>
              <label htmlFor="cms-img" className="mb-1.5 block text-note font-medium">Hero Image Key or HTTPS URL</label>
              <input id="cms-img" className="field" value={form.heroImage} onChange={(e) => setForm({ ...form, heroImage: e.target.value })} />
            </div>
            <div>
              <label htmlFor="cms-secret" className="mb-1.5 block text-note font-medium">Admin Passcode (for live DB write)</label>
              <input id="cms-secret" type="password" className="field" value={secret} onChange={(e) => setSecret(e.target.value)} placeholder="Optional unless ADMIN_SECRET set" />
            </div>

            <div className="flex flex-wrap items-center gap-4 sm:col-span-2">
              <button type="submit" disabled={saving} className="btn">
                {saving ? "Publishing…" : "Publish / Generate JSON"}
              </button>
              {status && <p className={`text-note ${status.ok ? "text-emerald-800" : "text-clay"}`}>{status.msg}</p>}
            </div>

            {exported && (
              <div className="sm:col-span-2">
                <p className="mb-1 font-mono text-[0.68rem] uppercase text-graphite">Generated Project Schema</p>
                <pre className="max-h-56 overflow-auto border border-char/15 bg-ivory p-3 font-mono text-xs text-char">{exported}</pre>
              </div>
            )}
          </form>

          {/* Active Projects & Session Analytics Log */}
          <div className="flex flex-col gap-8 lg:col-span-5">
            <div className="border border-char/20 bg-white p-6">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-clay">Live Portfolio Index ({projectsList.length})</p>
              <ul className="mt-4 divide-y divide-char/15">
                {projectsList.map((p) => (
                  <li key={p.slug} className="flex items-center justify-between gap-4 py-3">
                    <div>
                      <A href={`/projects/${p.slug}`} className="font-medium hover:text-clay">{p.title}</A>
                      <p className="font-mono text-[0.68rem] uppercase text-graphite">{p.type} · {p.location} · {p.area}</p>
                    </div>
                    <span className="font-mono text-[0.66rem] uppercase text-graphite">{p.status}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-char/20 bg-white p-6">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-clay">Conversion Events (This Session)</p>
              {events.length === 0 ? (
                <p className="mt-3 text-note text-graphite">
                  Interact with Save 4K Plate, Redline Mode, Project Filters, Brief Downloads, or Contact forms to watch live funnel events stream here and into Vercel Analytics / GA4.
                </p>
              ) : (
                <ul className="mt-3 max-h-60 space-y-2 overflow-auto font-mono text-xs">
                  {events.map((ev, idx) => (
                    <li key={`${ev.at}-${idx}`} className="border-b border-char/10 pb-2">
                      <span className="text-clay">{ev.name}</span>{" "}
                      <span className="text-graphite">{ev.props ? JSON.stringify(ev.props) : ""}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
