"use client";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { house, interiors, layers, materials, moves } from "@/lib/house";
import { calm, gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { ROOMS } from "@/lib/story";
import { Board } from "./Board";
import { Detail, Massing } from "./Drawings";
import { Lines } from "./Reveal";
import { A, useSite } from "./Shell";
import { useTilt } from "./tilt";

/** The stand-alone preview cannot hand out files, so the link appears only on the real site. */
const PDF = process.env.NEXT_PUBLIC_BASE_PATH === "." ? "" : "/board/kaviq-house-board.pdf";

/** Empty lengths of page that scroll the film along. What they show is described for screen readers. */
export function Chapters() {
  return (<>
    <section data-chapter="plans" data-tone="clear-dark" className="h-[820svh]"><h2 className="sr-only">Site plan and floor plans</h2><p className="sr-only">Seen from above, the roof lifts away to show the first floor, with three bedrooms, a study and a gallery, and then the ground floor, with the hall, kitchen, dining room, library, guest rooms and a pool room around a courtyard.</p></section>
    <section data-chapter="axo" data-tone="clear" className="h-[430svh]"><h2 className="sr-only">Exploded view</h2><p className="sr-only">The roofs and the first floor rise away from the ground floor.</p></section>
    <section data-chapter="elevations" data-tone="clear" className="h-[620svh]"><h2 className="sr-only">Elevations</h2><p className="sr-only">The four sides of the house, first as line drawings, then in full colour.</p></section>
    <section data-chapter="section" data-tone="clear" className="h-[470svh]"><h2 className="sr-only">Section</h2><p className="sr-only">A cut moves through the house to the fireplace. Warm air rises through the hall and leaves at the ridge. Rain is held on the flat roofs.</p></section>
    <Rooms />
  </>);
}

function Rooms() {
  const root = useRef<HTMLElement>(null), [at, setAt] = useState({ on: -1, here: false });
  // a word stands in each room and steps aside while we move to the next
  useGSAP(() => { ScrollTrigger.create({ trigger: root.current, start: "top bottom", end: "bottom bottom", onUpdate: (t) => { const c = 5 + t.progress, on = ROOMS.filter(([a]) => c >= a).length - 1, here = on >= 0 && c < ROOMS[on][1]; setAt((o) => (o.on === on && o.here === here ? o : { on, here })); } }); }, { scope: root });
  return (
    <section ref={root} data-chapter="rooms" data-tone="clear-dark" className="h-[900svh] text-ivory">
      <h2 className="sr-only">Inside the house</h2>
      <div className="pin gutter flex flex-col justify-end pb-[clamp(28px,6svh,72px)]"><div className="grid">
        {interiors.map((t, i) => (
          <div key={t.word} aria-hidden={!(at.here && i === at.on)} className="col-start-1 row-start-1 self-end transition-[clip-path] duration-[900ms] ease-cut" style={{ clipPath: i === at.on && at.here ? "inset(-10% -10% -10% -2%)" : i <= at.on ? "inset(-10% 110% -10% -2%)" : "inset(-10% -10% -10% 110%)" }}>
            <h3 className="text-[clamp(4rem,11.5vw,13.5rem)] leading-[0.98] tracking-[-0.065em]">{t.word}</h3><p className="mt-3 max-w-[34ch] text-title">{t.text}</p>
            <A href={`/walk?cam=${["hall", "dining", "court", "bedroom"][i]}`} className="tap pointer-events-auto mt-2 font-mono text-[0.76rem] uppercase tracking-[0.08em] text-sand hover:text-ivory"><span className="link">Walk this room in 3D →</span></A>
          </div>))}
      </div></div>
    </section>
  );
}

export function Moves() {
  const root = useRef<HTMLElement>(null), [at, setAt] = useState(0);
  useGSAP(() => {
    if (calm()) return setAt(4);
    ScrollTrigger.create({
      trigger: root.current,
      start: "top 60%",
      end: "bottom bottom",
      scrub: true,
      onUpdate: (t) => setAt((prev) => {
        const next = Math.round(Math.min(4, t.progress * 4.5) * 40) / 40;
        return Math.abs(next - prev) >= 0.025 ? next : prev;
      }),
    });
  }, { scope: root });
  const on = Math.min(3, Math.floor(Math.max(0, at - 0.02)));
  return (
    <section ref={root} id="studio" data-tone="ivory" className="relative h-[420svh] bg-ivory motion-reduce:h-auto">
      <div className="pin gutter grid items-center gap-x-8 pt-[72px] max-md:content-start max-md:gap-y-2 md:grid-cols-12">
        <Massing at={at} className="max-h-[76svh] w-full md:order-2 md:col-span-7" />
        <div className="md:col-span-5"><h2 className="max-w-[9em] text-heading">The form took four moves.</h2>
          <ol className="mt-[clamp(16px,4svh,44px)] grid gap-1">{moves.map((m, i) => (
            <li key={m.title} data-on={i === on} className="group"><h3 className="text-title transition-opacity duration-500 group-data-[on=false]:opacity-45">{i + 1}. {m.title}</h3><div className="grow" data-open={i === on}><p className="max-w-[36ch] text-lead text-graphite"><span className="block pb-4 pt-1">{m.text}</span></p></div></li>))}</ol></div>
      </div>
    </section>
  );
}

export function Materials() {
  const root = useRef<HTMLElement>(null), [on, setOn] = useState(1);
  useGSAP(() => {
    if (calm()) return;
    // sample boards swing open one after another, hinged on the left. On phones they fold up from below
    const flat = window.innerWidth < 768;
    gsap.fromTo(".slab", flat ? { rotationX: 80, transformOrigin: "50% 0%", transformPerspective: 1100 } : { rotationY: -86, z: -160, transformOrigin: "0% 50%", transformPerspective: 1500 }, { rotationX: 0, rotationY: 0, z: 0, stagger: 0.13, ease: "power1.out", scrollTrigger: { trigger: ".slabs", start: "top 88%", end: "top 12%", scrub: 0.4 } });
    const glow = (e: PointerEvent) => { const s = (e.target as Element).closest<HTMLElement>(".slab"); if (!s) return; const b = s.getBoundingClientRect(); s.style.setProperty("--mx", `${e.clientX - b.left}px`); s.style.setProperty("--my", `${e.clientY - b.top}px`); };
    const box = root.current!; box.addEventListener("pointermove", glow, { passive: true });
    gsap.fromTo(".slab img", { yPercent: -9 }, { yPercent: 9, ease: "none", scrollTrigger: { trigger: ".slabs", start: "top bottom", end: "bottom top", scrub: true } });
    return () => box.removeEventListener("pointermove", glow);
  }, { scope: root });
  return (
    <section ref={root} id="materials-section" data-tone="ivory" className="relative overflow-x-clip bg-ivory pt-[14svh]">
      <div className="gutter pb-[6svh]"><Lines className="max-w-[11em] text-display">Five materials, inside and out.</Lines></div>
      <div className="slabs flex h-[78svh] max-md:h-[86svh] max-md:flex-col">
        {materials.map((m, i) => (
          <button key={m.name} type="button" aria-pressed={on === i} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} onFocus={() => setOn(i)} onClick={() => setOn(i)} className="slab group relative min-h-0 min-w-0 basis-0 overflow-hidden text-left text-ivory transition-[flex-grow] duration-700 ease-cut focus-visible:-outline-offset-4" style={{ flexGrow: on === i ? 2.7 : 1 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={asset(`/img/${m.img}.webp`)} alt="" loading="lazy" className="absolute inset-x-0 top-[-12%] h-[124%] w-full object-cover" />
            <span aria-hidden className="absolute inset-0 opacity-0 mix-blend-soft-light transition-opacity duration-500 group-hover:opacity-100" style={{ background: "radial-gradient(circle 32rem at var(--mx,50%) var(--my,30%), rgb(255 238 205), transparent 70%)" }} />
            <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(20_20_20/.82),transparent_52%)]" />
            <span className="absolute bottom-0 left-0 right-0 block p-[clamp(14px,1.7vw,30px)]">
              <span className="block text-title">{m.name}</span>
              <span className={`block text-note transition-opacity duration-500 ${on === i ? "opacity-100" : "opacity-0"}`}>{m.use}</span>
              <span className={`mt-1.5 block max-w-[36ch] font-mono text-[0.74rem] text-sand transition-opacity duration-500 max-md:hidden ${on === i ? "opacity-95" : "opacity-0"}`}>{m.spec}</span>
            </span>
          </button>))}
      </div>
    </section>
  );
}

export function Eaves() {
  const root = useRef<HTMLElement>(null), [open, setOpen] = useState(0), [on, setOn] = useState<number | null>(null);
  useGSAP(() => { if (calm()) return setOpen(1); ScrollTrigger.create({ trigger: root.current, start: "top top", end: "bottom bottom", onUpdate: (t) => setOpen((prev) => { const next = Math.round(gsap.utils.clamp(0, 1, t.progress * 1.35) * 60) / 60; return Math.abs(next - prev) >= 0.015 ? next : prev; }) }); }, { scope: root });
  return (
    <section ref={root} id="eaves-section" data-tone="ivory" className="relative h-[280svh] bg-ivory motion-reduce:h-auto">
      <div className="pin gutter grid items-center gap-x-8 pt-[72px] max-md:content-start md:grid-cols-12">
        <Detail open={open} on={on} id="s" className="max-h-[82svh] w-full max-md:mb-3 max-md:max-h-[34svh] md:col-span-7" />
        <div className="md:col-span-5"><h2 className="max-w-[10em] text-heading">Where the wall becomes the roof.</h2>
          <ol className="mt-[clamp(12px,3.4svh,36px)] border-t border-stone" onPointerLeave={() => setOn(null)}>{layers.map((l, i) => (
            <li key={l.name} className="border-b border-stone"><button type="button" aria-pressed={on === i} onPointerEnter={(e) => e.pointerType === "mouse" && setOn(i)} onFocus={() => setOn(i)} onBlur={() => setOn(null)} onClick={() => setOn(i)} className="group flex w-full items-baseline gap-4 py-[clamp(5px,1.05svh,11px)] text-left"><span className="w-5 shrink-0 text-note tabular-nums text-graphite">{i + 1}</span><span><span className="font-semibold">{l.name}</span><span className={`block text-note text-graphite max-md:hidden`}>{l.text}</span></span></button></li>))}</ol>
          <p className="mt-3 text-note text-graphite">Drawn thicker than real, so each layer can be read.</p></div>
      </div>
    </section>
  );
}

/** The opening picture shrinks into the top of a board, and every drawing you scrolled past flies in to join it. */
export function BoardStory() {
  const root = useRef<HTMLElement>(null), dlg = useRef<HTMLDialogElement>(null), [full, setFull] = useState(false), { hold } = useSite();
  useGSAP(() => {
    if (calm()) return;
    const box = root.current!.querySelector<HTMLElement>(".sheet")!, hero = box.querySelector<HTMLElement>(".hero-tile")!, hand = box.parentElement!;
    const cover = () => Math.max(window.innerWidth / box.offsetWidth, window.innerHeight / hero.offsetHeight) * 1.02;
    const tl = gsap.timeline({ defaults: { ease: "none" }, scrollTrigger: { trigger: root.current, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true } });
    tl.fromTo(box, { scale: cover, x: () => window.innerWidth / 2 - (hand.offsetLeft + box.offsetWidth / 2), y: () => window.innerHeight / 2 - (hand.offsetTop + (hero.offsetHeight * cover()) / 2) , transformOrigin: "50% 0%" }, { scale: 1, x: 0, y: 0, duration: 0.42, ease: "power2.inOut" }, 0);
    const way: Record<string, gsap.TweenVars> = { left: { xPercent: -190, z: 520, rotationY: 58, rotation: -5 }, right: { xPercent: 190, z: 520, rotationY: -58, rotation: 5 }, down: { yPercent: 240, z: 620, rotationX: -62, rotation: 2 }, up: { autoAlpha: 0 } };
    box.querySelectorAll<HTMLElement>(".tile").forEach((t, i) => { const w = way[t.dataset.from!]; if (w) tl.fromTo(t, { ...w, transformPerspective: 1300 }, { xPercent: 0, yPercent: 0, z: 0, rotationX: 0, rotationY: 0, rotation: 0, autoAlpha: 1, duration: 0.3, ease: "power3.out" }, 0.3 + i * 0.018); });
    gsap.set(".board-words > *", { autoAlpha: 0, y: 40 });
    tl.fromTo(".board-words > *", { autoAlpha: 0, y: 40 }, { immediateRender: true, autoAlpha: 1, y: 0, stagger: 0.05, duration: 0.12, ease: "power2.out" }, 0.8).to({}, { duration: 0.06 });
  }, { scope: root });
  useTilt(root, ".hand", 7);
  useEffect(() => { const d = dlg.current; if (!d) return; if (full && !d.open) { d.showModal(); hold(true); } else if (!full && d.open) { d.close(); hold(false); } }, [full, hold]);
  return (
    <section ref={root} id="board" data-tone="char" className="relative h-[460svh] bg-char text-ivory motion-reduce:h-auto">
      <div className="pin motion-reduce:!static motion-reduce:!h-auto motion-reduce:py-24">
        <div className="gutter flex h-full items-center justify-center gap-[6vw] max-md:flex-col max-md:justify-start max-md:gap-6 max-md:pt-[76px]">
          <div className="board-words relative z-10 max-w-[25rem] md:order-2"><h2 className="text-heading max-md:text-[1.9rem]">One house, one board.</h2><p className="mt-4 text-lead text-sand max-md:mt-2">Everything you just scrolled past, on a single A1 sheet ready for a client or a competition.</p><p className="mt-7 max-md:mt-4"><button type="button" className="btn btn-inv" onClick={() => setFull(true)}>Open the full board</button></p></div>
          <div className="hand relative shrink-0"><div className="sheet w-[min(88vw,calc(90svh*594/841))] shrink-0 will-change-transform max-md:w-[min(86vw,calc(62svh*594/841))]"><Board id="p" className="board-fly !overflow-visible" /></div></div>
        </div>
      </div>
      <dialog ref={dlg} aria-label="Presentation board" className="lightbox overflow-auto" data-lenis-prevent onClose={() => { setFull(false); hold(false); }}>
        <div className="sticky left-0 top-0 z-10 flex w-[100vw] items-center justify-between bg-char px-5 py-2"><p className="font-semibold">{house.name}, presentation board</p><div className="flex items-center gap-6">{PDF && <a href={PDF} download className="tap font-semibold"><span className="link">Download as PDF</span></a>}<button type="button" className="tap px-2 font-semibold" onClick={() => setFull(false)}>Close</button></div></div>
        {full && <div className="mx-auto w-[max(96vw,1200px)] pb-10"><Board id="f" interactive /></div>}
      </dialog>
    </section>
  );
}
