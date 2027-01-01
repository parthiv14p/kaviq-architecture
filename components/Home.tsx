"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";
import { figures, services } from "@/lib/content";
import { house } from "@/lib/house";
import { calm, gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { isSoundOn, subscribeSound, toggleSound } from "@/lib/sound";
import { Img, src } from "./CutImage";
import { Preloader } from "./Preloader";
import { PracticeTrust } from "./PracticeTrust";
import { Footer } from "./Footer";
import { BoardStory, Chapters, Eaves, Materials, Moves } from "./House";
import { Stage } from "./Stage";
import { Focus, Lines } from "./Reveal";
import { Gallery } from "./Gallery";
import { Stages } from "./Stages";
import { DayDial } from "./DayDial";
import { ScaleRuler } from "./ScaleRuler";
import { A, useSite } from "./Shell";

export function Home() {
  const [loadPct, setLoadPct] = useState(0);
  const [stageReady, setStageReady] = useState(false);

  const handleLoadProgress = useCallback((p: number, r: boolean) => {
    setLoadPct((prev) => (p > prev ? p : prev));
    if (r) setStageReady(true);
  }, []);

  const handlePreloaderDone = useCallback(() => {
    window.dispatchEvent(new Event("stage-open"));
  }, []);

  return (
    <>
      <Stage onLoadProgress={handleLoadProgress} />
      <ScaleRuler />
      <div className="pointer-events-none relative z-10 [&>*:not([data-chapter])]:pointer-events-auto">
        <Hero /><Chapters /><Moves /><Materials /><Eaves /><BoardStory /><Gallery /><Stages /><Services /><Figures /><PracticeTrust /><Closing /><Footer />
      </div>
      <Preloader
        progress={loadPct}
        ready={stageReady}
        onDone={handlePreloaderDone}
      />
    </>
  );
}

function Hero() {
  const root = useRef<HTMLElement>(null), [ready, setReady] = useState(false), [part, setPart] = useState(0), [sound, setSound] = useState(false), clock = useRef(0), { play } = useSite();
  const hour = useCallback(() => { const p = clock.current, m = gsap.utils.clamp(0, 1); return m((p - 0.27) / 0.045) + m((p - 0.335) / 0.05); }, []);
  useEffect(() => { setSound(isSoundOn()); return subscribeSound(setSound); }, []);
  useEffect(() => { const go = () => setTimeout(() => setReady(true), 420); window.addEventListener("stage-open", go, { once: true }); const id = setTimeout(go, 9000); return () => { clearTimeout(id); window.removeEventListener("stage-open", go); }; }, []);
  useGSAP(() => {
    ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (t) => { if (calm()) gsap.set(".hero-foot", { autoAlpha: t.progress < 0.1 ? 1 : 0 }); setPart(t.progress < 0.09 ? 0 : t.progress < 0.36 ? 1 : t.progress < 0.45 ? 2 : 3); clock.current = t.progress; root.current!.querySelector<HTMLElement>(".hero-day")!.dataset.on = String(t.progress > 0.2 && t.progress < 0.45); } });
    if (calm()) return;
    gsap.to(".hero-foot", { y: 40, autoAlpha: 0, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", scrub: true, end: "9% top" } });
    gsap.from(".hero-foot > *", { autoAlpha: 0, y: 24, duration: 1, stagger: 0.12, delay: 1.4, ease: "power3.out" });
  }, { scope: root });
  const type = "text-[clamp(2.3rem,5.2vw,6.4rem)] leading-[1.05] tracking-[-0.05em] max-md:text-[10.4vw]";
  return (
    <section ref={root} data-chapter="hero" data-tone="clear" className="relative h-[920svh]">
      <div className="pin">
        <div className="gutter absolute inset-x-0 top-0 pt-[clamp(76px,11svh,120px)]"><Focus as="h1" on={ready && part === 0} className={type} lines={[{ text: "Designing Spaces.", className: "font-light text-graphite" }, { text: "Shaping Experiences." }]} /></div>
        <div className="gutter absolute inset-x-0 bottom-0 pb-[clamp(28px,6svh,72px)] text-ivory"><Focus on={part === 2} className="text-heading" lines={[{ text: "From the first line", className: "font-light" }, { text: "to the last light." }]} /></div>
        <div data-on="false" className="hero-day gutter absolute inset-x-0 bottom-0 flex justify-end pb-[clamp(10px,3svh,36px)] text-ivory opacity-0 transition-opacity duration-500 data-[on=true]:opacity-100 motion-reduce:hidden"><DayDial hours={3} read={hour} className="w-[min(30rem,38vw)] max-md:mb-[16svh] max-md:w-full" /></div>
        <div className="hero-foot gutter absolute inset-x-0 bottom-0 bg-[linear-gradient(to_top,rgb(244_241_234/.94)_30%,transparent)] pt-[14svh] flex flex-wrap items-end justify-between gap-x-8 gap-y-4 pb-[clamp(18px,3.6svh,40px)]">
          <div className="pointer-events-auto flex flex-wrap items-center gap-x-7 gap-y-2"><A href="/#projects" className="btn">Explore Projects</A><button type="button" onClick={() => { trackEvent("play_film"); if (!isSoundOn()) void toggleSound(true); play(); }} className="tap gap-2.5 font-semibold motion-reduce:hidden"><svg aria-hidden viewBox="0 0 12 14" className="h-3.5 w-3" fill="currentColor"><path d="M0 0l12 7-12 7z" /></svg><span className="link">Play the film</span></button><button type="button" onClick={() => { trackEvent("save_4k_plate"); window.dispatchEvent(new Event("film-capture-4k")); }} className="tap gap-2 font-mono text-[0.76rem] uppercase tracking-[0.06em] text-graphite hover:text-char"><span className="link">Save 4K Plate</span></button><button type="button" onClick={() => void toggleSound()} className="tap gap-2 font-mono text-[0.78rem] uppercase tracking-[0.06em] text-graphite hover:text-char"><span className={`h-2 w-2 rounded-full ${sound ? "bg-clay" : "bg-stone"}`} /><span>{sound ? "Sound On" : "Enable Sound"}</span></button><A href="/#board" className="tap font-semibold"><span className="link">See the finished board</span></A></div>
          <p className="max-w-[30ch] text-note md:text-right">{BRAND.conceptNote && <strong className="mb-2 block font-semibold">{BRAND.conceptNote}</strong>}{house.name}, {BRAND.featured.kind.toLowerCase()}. <span className="hidden [@media(hover:hover)]:md:inline">Move over the drawing to see it finished. </span>Scroll to build it, then take it apart.</p>
        </div>
      </div>
    </section>
  );
}

function Services() {
  const root = useRef<HTMLElement>(null), [open, setOpen] = useState<number | null>(null), [over, setOver] = useState(0);
  useGSAP(() => {
    if (calm() || !window.matchMedia("(hover: hover) and (min-width: 1024px)").matches) return;
    const box = root.current!.querySelector<HTMLElement>(".peek")!, list = root.current!.querySelector<HTMLElement>("ul")!;
    const y = gsap.quickTo(box, "y", { duration: 0.8, ease: "power3" }), x = gsap.quickTo(box, "x", { duration: 0.8, ease: "power3" });
    gsap.set(box, { clipPath: "inset(0% 0% 0% 100%)" });
    const move = (e: PointerEvent) => { const r = list.getBoundingClientRect(); y(gsap.utils.clamp(0, r.height - box.offsetHeight, e.clientY - r.top - box.offsetHeight / 2)); x((e.clientX / innerWidth - 0.5) * 60); };
    const show = () => gsap.to(box, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.7, ease: "cut" }), hide = () => gsap.to(box, { clipPath: "inset(0% 0% 0% 100%)", duration: 0.6, ease: "cut" });
    list.addEventListener("pointermove", move); list.addEventListener("pointerenter", show); list.addEventListener("pointerleave", hide);
    return () => { list.removeEventListener("pointermove", move); list.removeEventListener("pointerenter", show); list.removeEventListener("pointerleave", hide); };
  }, { scope: root });
  return (
    <section ref={root} id="services" data-tone="char" className="relative bg-char py-[16svh] text-ivory">
      <div className="gutter">
        <Lines className="max-w-[12em] text-display">What we can do for a place.</Lines>
        <div className="relative mt-[9svh]">
          <ul>
            {services.map((s, i) => (
              <li key={s.name} className="border-t border-graphite last:border-b" onPointerEnter={() => setOver(i)}>
                <h3><button type="button" aria-expanded={open === i} aria-controls={`service-${i}`} onClick={() => setOpen(open === i ? null : i)} className="group flex w-full items-center justify-between gap-6 py-[clamp(14px,2.1svh,24px)] text-left text-heading">
                  <span className="transition-transform duration-500 ease-cut group-hover:translate-x-4">{s.name}</span>
                  <span aria-hidden className={`relative h-5 w-5 shrink-0 transition-transform duration-500 ease-cut before:absolute before:left-0 before:top-1/2 before:h-px before:w-full before:bg-current after:absolute after:left-1/2 after:top-0 after:h-full after:w-px after:bg-current ${open === i ? "rotate-45" : ""}`} />
                </button></h3>
                <div id={`service-${i}`} className="grow" data-open={open === i}>
                  <div><div className="grid gap-6 pb-10 pt-2 md:grid-cols-12 md:pl-4">
                    <p className="max-w-[40ch] text-lead md:col-span-4">{s.text}</p>
                    <p className="text-note text-sand md:col-span-3">You receive<br /><span className="text-body text-ivory">{s.gives}</span></p>
                    <Img name={s.img} alt="" sizes="100vw" className="aspect-[4/3] w-full object-cover lg:hidden" />
                    <p className="md:col-span-7"><A href="/contact" className="tap font-semibold"><span className="link">Ask about this service</span></A></p>
                  </div></div>
                </div>
              </li>
            ))}
          </ul>
          <div aria-hidden className="peek pointer-events-none absolute right-[4%] top-0 hidden aspect-[4/5] w-[25vw] overflow-hidden lg:block" style={{ clipPath: "inset(0% 0% 0% 100%)" }}>
            {services.map((s, i) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={s.name} src={src(s.img, true)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-[clip-path] duration-700 ease-cut" style={{ clipPath: i <= over ? "inset(0 0 0 0)" : "inset(0 0 0 100%)" }} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Stays out of the page until real figures are added in lib/content.ts. */
function Figures() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (!root.current || calm()) return;
    root.current.querySelectorAll<HTMLElement>("[data-n]").forEach((el) => { const o = { n: 0 }, to = Number(el.dataset.n); gsap.to(o, { n: to, duration: 1.6, ease: "power3.out", onUpdate: () => { el.textContent = String(Math.round(o.n)); }, scrollTrigger: { trigger: el, start: "top 85%" } }); });
  }, { scope: root });
  if (!figures.length) return null;
  return (
    <section ref={root} data-tone="ivory" className="gutter relative bg-ivory py-[16svh]">
      <dl className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">{figures.map((f) => <div key={f.label} className="flex flex-col-reverse border-t border-char pt-4"><dt>{f.label}</dt><dd data-n={f.value} className="text-display tabular-nums">{f.value}</dd></div>)}</dl>
    </section>
  );
}

function Closing() {
  const root = useRef<HTMLElement>(null);
  useGSAP(() => {
    if (calm()) return;
    gsap.from(".ask > *", { autoAlpha: 0, y: 46, stagger: 0.14, duration: 1, ease: "power3.out", scrollTrigger: { trigger: root.current, start: "38% bottom", toggleActions: "play none none reverse" } });
  }, { scope: root });
  return (
    <section ref={root} data-chapter="closing" data-tone="clear-dark" className="relative h-[300svh] text-ivory">
      <div className="pin gutter flex flex-col justify-between pb-[clamp(12px,3svh,36px)] pt-[clamp(84px,12svh,124px)]">
        <div className="ask pointer-events-auto flex flex-col items-start gap-6">
          <h2 className="text-display">Have a Space in Mind?</h2>
          <p className="text-lead">Let&rsquo;s explore what is possible together.</p>
          <div className="flex flex-wrap gap-4"><A href="/contact" className="btn btn-inv">Start a Project</A><button type="button" onClick={() => window.dispatchEvent(new Event("film-capture-4k"))} className="btn btn-line-inv">Save 4K Plate</button><A href="/contact#details" className="btn btn-line-inv">Contact the Studio</A></div>
        </div>
        <div className="hours pointer-events-auto w-full max-w-[40rem]"><p className="text-lead">The same view at another hour. Move the sun.</p><DayDial /></div>
      </div>
    </section>
  );
}
