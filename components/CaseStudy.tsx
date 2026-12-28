"use client";
import { useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import type { Project } from "@/lib/content";
import { calm, gsap, useGSAP } from "@/lib/motion";
import { Drift, Img } from "./CutImage";
import { Footer } from "./Footer";
import { Lines } from "./Reveal";
import { A, useSite } from "./Shell";

export function CaseStudy({ p, next, prev }: { p: Project; next: Project; prev: Project }) {
  const root = useRef<HTMLDivElement>(null), { onEnter } = useSite();
  const [box, setBox] = useState<number | null>(null);
  const heroPhoto = p.images?.hero || `${p.slug}-hero`;
  const heroInk = p.images?.heroInk || `${p.slug}-hero-ink`;
  const altPhoto = p.images?.alt || `${p.slug}-alt`;
  const planImg = p.images?.plan || `${p.slug}-plan`;
  const secImg = p.images?.sec || `${p.slug}-sec`;
  const gallery = [
    { name: heroPhoto, alt: p.alts.hero, wide: true },
    { name: altPhoto, alt: p.alts.second, wide: false },
    { name: heroInk, alt: `Line drawing: ${p.alts.hero}`, wide: true },
    { name: planImg, alt: `Floor plan of ${p.title}`, wide: true },
    { name: secImg, alt: `Section through ${p.title}`, wide: true },
  ];

  useGSAP((_, safe) => {
    const hero = root.current!.querySelector<HTMLElement>(".case-hero")!;
    if (calm()) return;
    // arrive on the drawing, then build it
    gsap.set(hero, { "--c": 100 }); gsap.set(".case-title", { autoAlpha: 0 });
    onEnter(safe!(() => {
      gsap.to(hero, { "--c": 0, duration: 1.7, delay: 0.15, ease: "cut" });
      gsap.fromTo(".case-title", { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 1, delay: 1.1, ease: "power3.out" });
    }) as () => void);
    gsap.to(hero.querySelectorAll("img"), { scale: 1.14, yPercent: 7, ease: "none", scrollTrigger: { trigger: hero, start: "top top", end: "bottom top", scrub: true } });
    gsap.utils.toArray<HTMLElement>(".sheet").forEach((el) => {
      gsap.fromTo(el.querySelector(".draw"), { clipPath: "inset(0% 100% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "top 15%", scrub: 0.5 } });
      gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", end: "top 15%", scrub: 0.5 } }).fromTo(el.querySelector(".pen"), { left: "0%", opacity: 1 }, { left: "100%", ease: "none", duration: 1 }).to(el.querySelector(".pen"), { opacity: 0, duration: 0.001 });
    });
    gsap.from(".swatch", { clipPath: "inset(100% 0% 0% 0%)", duration: 1, stagger: 0.12, ease: "cut", scrollTrigger: { trigger: ".swatches", start: "top 78%" } });
    gsap.fromTo(".next-img", { yPercent: -10, scale: 1.2 }, { yPercent: 10, scale: 1.2, ease: "none", scrollTrigger: { trigger: ".next", start: "top bottom", end: "bottom top", scrub: true } });
  }, { scope: root });

  return (
    <div ref={root}>
      <section data-tone="clear" className="relative h-svh">
        <div className="case-hero cut h-full w-full">
          <Img name={heroInk} alt="" eager className="fill" />
          <div className="lit"><Img name={heroPhoto} alt={p.alts.hero} eager className="fill" /></div>
          <span className="edge" aria-hidden />
        </div>
        <h1 className="case-title gutter absolute inset-x-0 top-[clamp(76px,12svh,120px)] text-[clamp(2.8rem,8.4vw,10rem)] leading-[0.98] tracking-[-0.06em]">{p.title}</h1>
      </section>

      <section data-tone="ivory" className="gutter grid gap-y-10 bg-ivory py-[14svh] md:grid-cols-12 md:gap-x-6">
        <dl className="grid grid-cols-2 content-start gap-x-6 gap-y-5 text-note md:col-span-3 md:grid-cols-1">
          {[["Type", p.type], ["Location", p.location], ["Year", p.year], ["Area", p.area], ["Status", p.status]].map(([k, v]) => <div key={k}><dt className="text-graphite">{k}</dt><dd className="text-body">{v}</dd></div>)}
        </dl>
        <Lines as="p" className="text-heading md:col-span-8 md:col-start-5">{p.intro}</Lines>
      </section>

      <Sheet name={secImg} title="The idea" text={p.concept} note={p.sectionNote} alt={`Section through ${p.title}. Everything in black has been cut through.`} />

      <section data-tone="ivory" className="gutter grid items-center gap-y-10 bg-ivory py-[16svh] md:grid-cols-12 md:gap-x-6">
        <Drift name={altPhoto} alt={p.alts.second} sizes="(min-width: 768px) 50vw, 100vw" className="aspect-[4/5] md:col-span-6" />
        <div className="md:col-span-5 md:col-start-8"><Lines className="text-heading">How it developed</Lines><p className="mt-6 max-w-[44ch] text-lead">{p.process}</p></div>
      </section>

      <Compare p={p} />

      <section data-tone="ivory" className="bg-ivory pt-[16svh]">
        <Lines className="gutter text-heading">Materials</Lines>
        <ul className="swatches mt-10 grid md:grid-cols-3">
          {p.materials.map((m, i) => { const dark = ["#39433f", "#6b513a", "#5f4936", "#8a6c49"].includes(m.tone); return (
            <li key={m.name} className={`swatch flex min-h-[38svh] flex-col justify-end p-[clamp(20px,3.9vw,40px)] md:min-h-[64svh] ${dark ? "text-ivory" : "text-char"}`} style={{ background: m.tone, marginTop: i ? 0 : undefined }}><h3 className="text-title">{m.name}</h3><p>{m.note}</p></li>
          ); })}
        </ul>
      </section>

      <Sheet name={planImg} title="The plan" text={p.planNote} alt={`Floor plan of ${p.title}, cut at eye level. Walls are shown in black.`} flip />

      <section data-tone="ivory" className="gutter bg-ivory pb-[18svh]">
        <Lines className="text-heading">All images</Lines>
        <ul className="mt-10 grid grid-cols-2 items-end gap-4 md:grid-cols-5 md:gap-6">
          {gallery.map((g, i) => (
            <li key={g.name}><button type="button" onClick={() => setBox(i)} data-cursor="Enlarge" aria-label={`Enlarge: ${g.alt}`} className="group block w-full overflow-hidden border border-stone"><Img name={g.name} alt="" sizes="(min-width: 768px) 20vw, 50vw" className={`w-full object-cover transition-transform duration-700 ease-cut group-hover:scale-105 ${g.wide ? "aspect-[16/10]" : "aspect-[4/5]"}`} /></button></li>
          ))}
        </ul>
      </section>
      <Lightbox items={gallery} at={box} set={setBox} />

      <section data-tone="clear" className="next relative">
        <A href={`/projects/${next.slug}`} cover={`${next.slug}-hero`} data-cursor="Next" className="relative block h-[104svh] overflow-hidden bg-ivory">
          <span className="absolute inset-x-0 bottom-0 top-[33svh] overflow-hidden"><Img name={`${next.slug}-hero-ink`} alt="" className="next-img h-full w-full object-cover" /></span>
          <span className="gutter absolute inset-x-0 top-[10svh] block"><span className="text-title">Next project</span><span className="block text-[clamp(2.8rem,8.4vw,10rem)] leading-[0.98] tracking-[-0.06em]">{next.title}</span></span>
        </A>
        <div className="gutter flex flex-wrap items-center justify-between gap-4 bg-ivory py-10"><A href={`/projects/${prev.slug}`} cover={`${prev.slug}-hero`} className="tap font-semibold"><span className="link">Previous: {prev.title}</span></A><A href="/contact" className="btn">Start a Project</A></div>
      </section>
      <Footer />
    </div>
  );
}

/** A drawing that is drawn as you scroll, on a sheet that stays still. */
function Sheet({ name, title, text, note, alt, flip }: { name: string; title: string; text: string; note?: string; alt: string; flip?: boolean }) {
  return (
    <section data-tone="ivory" className="sheet relative bg-ivory md:h-[190svh]">
      <div className="gutter grid content-center items-center gap-y-8 max-md:py-[10svh] md:sticky md:top-0 md:h-svh md:grid-cols-12 md:gap-x-6">
        <div className={`md:col-span-3 ${flip ? "md:order-2 md:col-start-10" : ""}`}><h2 className="text-heading">{title}</h2><p className="mt-5 max-w-[40ch] text-lead">{text}</p>{note && <p className="mt-5 max-w-[40ch] text-note text-graphite">{note}</p>}</div>
        <div className={`relative md:col-span-9 ${flip ? "" : ""}`}><div className="draw"><Img name={name} alt={alt} sizes="(min-width: 768px) 72vw, 100vw" className="max-h-[84svh] w-full object-contain" /></div><span aria-hidden className="pen absolute inset-y-0 w-px bg-char opacity-0" /></div>
      </div>
    </section>
  );
}

/** Interactive Render-vs-Built / Drawing-vs-Building split wipe slider. */
function Compare({ p }: { p: Project }) {
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);
  const trackedRef = useRef(false);
  const beforeLabel = p.compare?.beforeLabel || "Architectural Line Study";
  const afterLabel = p.compare?.afterLabel || "Finished Spatial Build";
  const beforeImg = p.compare?.beforeImg || p.images?.heroInk || `${p.slug}-hero-ink`;
  const afterImg = p.compare?.afterImg || p.images?.hero || `${p.slug}-hero`;

  useGSAP(() => {
    const el = root.current!, i = input.current!, o = { c: 50 };
    const paint = () => { el.style.setProperty("--c", String(o.c)); i.value = String(o.c); };
    paint();
    if (!calm()) gsap.fromTo(o, { c: 96 }, { c: 50, duration: 1.6, ease: "cut", onUpdate: paint, scrollTrigger: { trigger: el, start: "top 45%" } });
    const set = () => {
      gsap.killTweensOf(o);
      o.c = Number(i.value);
      el.style.setProperty("--c", i.value);
      if (!trackedRef.current) {
        trackedRef.current = true;
        trackEvent("case_study_wipe", { slug: p.slug });
      }
    };
    i.addEventListener("input", set); return () => i.removeEventListener("input", set);
  }, { scope: root });
  return (
    <section data-tone="clear" aria-label="Compare the drawing or render with the finished building" className="relative">
      <div ref={root} className="cut aspect-[4/5] w-full md:aspect-auto md:h-svh">
        <Img name={beforeImg} alt={`${beforeLabel}: ${p.title}`} className="fill" />
        <div className="lit"><Img name={afterImg} alt={`${afterLabel}: ${p.title}`} className="fill" /></div>
        <span className="edge" aria-hidden />
        <input ref={input} type="range" min="0" max="100" step="0.1" defaultValue="50" aria-label="Move the line between drawing or render and finished building" className="range" style={{ left: -24, width: "calc(100% + 48px)" }} />
      </div>
      <div aria-hidden className="pointer-events-none gutter absolute inset-x-0 bottom-6 z-20 flex flex-wrap items-center justify-between gap-2 font-mono text-[0.68rem] uppercase tracking-[0.09em]">
        <span className="border border-char/25 bg-ivory/88 px-3 py-1 text-char backdrop-blur-sm">← {beforeLabel}</span>
        <span className="border border-ivory/35 bg-char/78 px-3 py-1 text-ivory backdrop-blur-sm">{afterLabel} →</span>
      </div>
    </section>
  );
}

function Lightbox({ items, at, set }: { items: { name: string; alt: string }[]; at: number | null; set: (n: number | null) => void }) {
  const d = useRef<HTMLDialogElement>(null), { hold } = useSite();
  const open = at !== null, n = items.length;
  useEffect(() => {
    const el = d.current!;
    if (open && !el.open) { el.showModal(); hold(true); } else if (!open && el.open) { el.close(); hold(false); }
  }, [open, hold]);
  const step = (by: number) => at !== null && set((at + by + n) % n);
  const start = useRef(0);
  return (
    <dialog ref={d} aria-label="Image viewer" className="lightbox" onClose={() => { set(null); hold(false); }} onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }} onPointerDown={(e) => { start.current = e.clientX; }} onPointerUp={(e) => { const m = e.clientX - start.current; if (e.pointerType !== "mouse" && Math.abs(m) > 60) step(m < 0 ? 1 : -1); }}>
      {at !== null && (
        <div className="flex h-full flex-col">
          <div className="gutter flex items-center justify-between py-3"><span className="text-note tabular-nums">{at + 1} of {n}</span><button type="button" className="tap px-2 font-semibold" onClick={() => set(null)}>Close</button></div>
          <div className="min-h-0 flex-1 px-4"><Img key={items[at].name} name={items[at].name} alt={items[at].alt} className="h-full w-full object-contain" /></div>
          <div className="gutter flex items-center justify-between gap-6 py-4"><button type="button" className="tap px-2 font-semibold" onClick={() => step(-1)}>Previous</button><p className="hidden max-w-[60ch] text-center text-note text-sand md:block">{items[at].alt}</p><button type="button" className="tap px-2 font-semibold" onClick={() => step(1)}>Next</button></div>
        </div>
      )}
    </dialog>
  );
}
