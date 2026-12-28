"use client";
import { useEffect, useRef, useState } from "react";
import { projects } from "@/lib/content";
import { calm, gsap, useGSAP } from "@/lib/motion";
import { Img } from "./CutImage";
import { A, useSite } from "./Shell";

const GLYPHS = "ABCDEFGHJKLMNPRSTUVXYZ/<>[]{}=+*#";
/** A title that finds its letters from left to right when its slide arrives. */
function Settle({ text, on }: { text: string; on: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current!; if (!on || calm()) return;
    const o = { k: 0 }, t = gsap.to(o, { k: 1, duration: 0.5, ease: "none", onUpdate: () => { const n = text.length, k = o.k * 1.15 - 0.1; el.textContent = [...text].map((c, i) => (c === " " || i / n < k ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)])).join(""); }, onComplete: () => { el.textContent = text; } });
    return () => { t.kill(); el.textContent = text; };
  }, [on, text]);
  return <><span className="sr-only">{text}</span><span ref={ref} aria-hidden>{text}</span></>;
}

/** Sample projects on a sideways track. Each picture turns in like a page, rests flat, and turns away. */
export function Gallery() {
  const root = useRef<HTMLElement>(null), [on, setOn] = useState(-1), { to } = useSite(), n = projects.length;
  useGSAP(() => {
    if (calm()) { setOn(0); return; }
    const mm = gsap.matchMedia();
    mm.add({ wide: "(min-width: 768px)", small: "(max-width: 767px)" }, (c) => {
      const track = root.current!.querySelector<HTMLElement>(".track")!, slides = gsap.utils.toArray<HTMLElement>(".slide", track), step = () => slides[1].offsetLeft - slides[0].offsetLeft, rest = c.conditions!.wide ? 0.63 : 0.5;
      const turn = () => { const W = window.innerWidth; slides.forEach((s) => {
        const card = s.querySelector<HTMLElement>(".card")!, words = s.querySelector<HTMLElement>(".words")!, x = gsap.getProperty(track, "x") as number, mid = s.offsetLeft + x + card.offsetLeft + card.offsetWidth / 2, d = mid / W - rest;
        gsap.set(card, { transformPerspective: W * 0.9, rotationY: gsap.utils.clamp(-62, 32, d < 0 ? d * 120 : d * 70), transformOrigin: d < 0 ? "100% 50%" : "0% 50%" });
        gsap.set(card.firstElementChild, { scale: 1.18, xPercent: gsap.utils.clamp(-8, 8, d * -11) }); // the view inside moves slower than its frame
        gsap.set(words, { opacity: gsap.utils.clamp(0.08, 1, 1 - Math.abs((s.offsetLeft + x) / step()) * 1.1) });
      }); };
      gsap.to(track, { x: () => -step() * (n - 1), ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.5, invalidateOnRefresh: true, onUpdate: (t) => setOn(Math.round(t.progress * (n - 1))), onEnter: () => setOn(0), onRefresh: turn }, onUpdate: turn });
      gsap.fromTo(".gallery-line", { scaleX: 0 }, { scaleX: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: true } });
      turn();
    });
  }, { scope: root });
  const jump = (d: number) => { const el = root.current!, i = gsap.utils.clamp(0, n - 1, Math.max(0, on) + d); to(el.getBoundingClientRect().top + window.scrollY + ((el.offsetHeight - window.innerHeight) * i) / (n - 1)); };
  const peekInk = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`); e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`); };
  const chev = "absolute top-1/2 z-10 hidden h-12 w-12 -translate-y-1/2 place-items-center text-sand transition-colors hover:text-ivory disabled:opacity-25 md:grid motion-reduce:!hidden";
  return (
    <section ref={root} id="projects" data-tone="char" className="relative bg-char text-ivory motion-safe:h-[440svh]">
      <h2 className="sr-only">Projects</h2>
      <div className="overflow-clip motion-safe:sticky motion-safe:top-0 motion-safe:h-svh">
        <div className="track flex h-full w-max will-change-transform motion-reduce:w-full motion-reduce:flex-col motion-reduce:gap-20 motion-reduce:py-20">
          {projects.map((p, i) => (
            <article key={p.slug} className="slide relative h-svh w-screen shrink-0 md:w-[80vw]">
              <div className="words absolute left-[7vw] top-[13svh] w-[86vw] md:left-[8vw] md:top-1/2 md:w-[27vw] md:-translate-y-1/2">
                <p className="font-mono text-[0.75rem] uppercase tracking-[0.06em] text-sand">{p.type} · {p.location} · {p.area}</p>
                <h3 className="mt-3 text-[clamp(2.4rem,5vw,6rem)] leading-[0.98] tracking-[-0.05em]"><Settle text={p.title} on={on === i} /></h3>
                <p className="mt-[clamp(14px,3svh,30px)] border-t border-graphite pt-4 text-lead max-md:text-body">{p.line}</p>
                <p className="mt-3 text-note text-sand max-md:hidden">{p.materials.map((m) => m.name).join(", ")}.</p>
                <p className="mt-[clamp(8px,3svh,30px)] flex flex-wrap items-center gap-6"><A href={`/projects/${p.slug}`} cover={p.slug + "-hero"} className="tap font-semibold"><span className="link">View {p.title}</span></A><A href="/projects" className="tap text-note text-sand hover:text-ivory"><span className="link">All projects</span></A></p>
              </div>
              <A href={`/projects/${p.slug}`} cover={p.slug + "-hero"} tabIndex={-1} aria-hidden data-cursor="Open" onPointerMove={peekInk} className="card group absolute bottom-[8svh] left-[7vw] block h-[40svh] w-[86vw] overflow-hidden bg-graphite md:bottom-auto md:left-[41vw] md:top-[calc(50%-min(32svh,17.5vw))] md:h-[min(64svh,35vw)] md:w-[44vw]">
                <Img name={p.slug + "-hero"} alt="" sizes="(min-width: 768px) 46vw, 88vw" className="h-full w-full object-cover" />
                <span aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ WebkitMaskImage: "radial-gradient(circle 125px at var(--mx, 50%) var(--my, 50%), black 42%, transparent 100%)", maskImage: "radial-gradient(circle 125px at var(--mx, 50%) var(--my, 50%), black 42%, transparent 100%)" }}>
                  <Img name={p.slug + "-hero-ink"} alt="" sizes="(min-width: 768px) 46vw, 88vw" className="h-full w-full object-cover" />
                </span>
              </A>
            </article>))}
        </div>
        <button type="button" className={`${chev} left-[1.6vw]`} aria-label="Previous project" disabled={on <= 0} onClick={() => jump(-1)}><svg viewBox="0 0 20 20" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M12.5 4 6.5 10l6 6" /></svg></button>
        <button type="button" className={`${chev} right-[1.6vw]`} aria-label="Next project" disabled={on >= n - 1} onClick={() => jump(1)}><svg viewBox="0 0 20 20" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M7.5 4l6 6-6 6" /></svg></button>
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-0.5 bg-graphite motion-reduce:hidden"><div className="gallery-line h-full origin-left bg-ivory" /></div>
      </div>
    </section>
  );
}
