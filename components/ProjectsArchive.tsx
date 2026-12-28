"use client";
import { useMemo, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";
import { projects as defaultProjects, type Project } from "@/lib/content";
import { playSheetTick } from "@/lib/sound";
import { Img } from "./CutImage";
import { Footer } from "./Footer";
import { Lines } from "./Reveal";
import { A } from "./Shell";

const TYPES = ["All", "Residential", "Institutional", "Interior", "Hospitality"] as const;

export function ProjectsArchive({ items = defaultProjects }: { items?: Project[] }) {
  const [filter, setFilter] = useState<(typeof TYPES)[number]>("All");

  const filtered = useMemo(
    () => (filter === "All" ? items : items.filter((p) => p.type === filter)),
    [filter, items]
  );

  const peekInk = (e: React.PointerEvent<HTMLElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <>
      <section data-tone="ivory" className="gutter bg-ivory pb-[16svh] pt-[clamp(110px,18svh,190px)]">
        <div className="flex flex-wrap items-end justify-between gap-8 border-b border-char/20 pb-10">
          <div>
            <p className="font-mono text-[0.78rem] uppercase tracking-[0.08em] text-graphite">
              Architectural Index · {String(filtered.length).padStart(2, "0")} Works
            </p>
            <Lines as="h1" now className="mt-3 max-w-[10em] text-display">
              Selected projects and spatial studies.
            </Lines>
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter projects by typology">
            {TYPES.map((t) => {
              const active = filter === t;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    setFilter(t);
                    playSheetTick(0.65);
                    trackEvent("projects_filter", { typology: t });
                  }}
                  className={`border px-4 py-2 font-mono text-[0.78rem] uppercase tracking-[0.06em] transition-colors ${
                    active
                      ? "border-char bg-char text-ivory"
                      : "border-char/25 bg-white text-char hover:border-char"
                  }`}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2">
          {filtered.map((p, i) => (
            <article key={p.slug} className="group flex flex-col border-b border-char/15 pb-8">
              <A
                href={`/projects/${p.slug}`}
                cover={`${p.slug}-hero`}
                data-cursor="Open"
                onPointerMove={peekInk}
                className="relative block aspect-[16/10] w-full overflow-hidden bg-char/5"
              >
                <Img
                  name={p.images?.hero || `${p.slug}-hero`}
                  alt={p.alts.hero}
                  sizes="(min-width: 768px) 46vw, 100vw"
                  eager={i < 2}
                  className="h-full w-full object-cover transition-transform duration-700 ease-cut group-hover:scale-[1.03]"
                />
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    WebkitMaskImage: "radial-gradient(circle 140px at var(--mx, 50%) var(--my, 50%), black 40%, transparent 100%)",
                    maskImage: "radial-gradient(circle 140px at var(--mx, 50%) var(--my, 50%), black 40%, transparent 100%)",
                  }}
                >
                  <Img
                    name={p.images?.heroInk || `${p.slug}-hero-ink`}
                    alt=""
                    sizes="(min-width: 768px) 46vw, 100vw"
                    className="h-full w-full object-cover"
                  />
                </span>
              </A>

              <div className="mt-5 flex items-baseline justify-between gap-4">
                <h2 className="text-heading">
                  <A href={`/projects/${p.slug}`} cover={`${p.slug}-hero`} className="hover:underline underline-offset-4">
                    {p.title}
                  </A>
                </h2>
                <span className="shrink-0 font-mono text-[0.76rem] uppercase tracking-[0.06em] text-graphite">
                  {p.type}
                </span>
              </div>

              <p className="mt-2 max-w-[48ch] text-lead text-graphite">{p.line}</p>

              <div className="mt-5 flex flex-wrap items-center justify-between gap-4 pt-2">
                <div className="flex flex-wrap items-center gap-4 font-mono text-[0.75rem] text-graphite">
                  <span>{p.location}</span>
                  <span>·</span>
                  <span>{p.area}</span>
                  <span>·</span>
                  <span>{p.year}</span>
                </div>
                <div className="flex items-center gap-2" aria-label="Primary materials">
                  {p.materials.map((m) => (
                    <span
                      key={m.name}
                      title={m.name}
                      className="h-3.5 w-3.5 rounded-full border border-char/25"
                      style={{ backgroundColor: m.tone }}
                    />
                  ))}
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-6 border border-char/20 bg-white p-8">
          <div>
            <p className="font-mono text-[0.75rem] uppercase tracking-[0.08em] text-clay">Featured Architectural Study</p>
            <p className="mt-1 text-title">{BRAND.featured.name} — interactive film, plans &amp; A1 board</p>
          </div>
          <div className="flex flex-wrap gap-4">
            <A href="/" className="btn">Open Interactive Story</A>
            <A href="/board" className="btn btn-line">View A1 Board</A>
          </div>
        </div>
      </section>
      <Footer />
    </>
  );
}
