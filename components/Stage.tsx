"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { createFilm, OVER, SHOTS, type Film, type Shot } from "@/lib/film";
import { area, house, sheets, type Room } from "@/lib/house";
import { calm, gsap, ScrollTrigger } from "@/lib/motion";
import { daylight } from "@/lib/daylight";
import { buildStory, CHAPTERS, DRAWN, END, onPaper, RESTS, SCENES, start, view, type Track } from "@/lib/story";
import { FRAME, North, Plan } from "./Drawings";
import { AxoMarks, SectionMarks, SiteMarks } from "./Marks";
import { useSite } from "./Shell";

/** The scene that takes each drawing away. */
const OVERS = { first: SCENES.findIndex((c) => c.shot === "plan1"), ground: SCENES.findIndex((c) => c.shot === "axo") };
/** Pictures to fetch once a chapter comes near. */
const AHEAD: Shot[][] = [["build", "rise"], ["plan2", "plan1"], ["axo"], ["ink0", "elev0", "ink1", "elev1", "ink2", "elev2", "ink3", "elev3"], ["sec"], ["walk0", "walk1", "walk3", "walk2"], ["day"]];

/**
 * The film behind the page. One GSAP timeline holds the whole story; each chapter of the page
 * adds its own scroll progress to the timeline's clock. Drawings are laid over the film in the same frame.
 */
export function Stage() {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), line = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null);
  const load = useRef<HTMLDivElement>(null), bars = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), photo = useRef<HTMLImageElement>(null), jumpTo = useRef<(t: number) => void>(() => {});
  const [state, setState] = useState<"loading" | "live" | "still">("loading"), [tall, setTall] = useState(false);
  const [sheet, setSheet] = useState(0), [room, setRoom] = useState<Room | null>(null), site = useSite();
  const enter = useCallback((r: Room | null) => setRoom(r), []);

  useEffect(() => {
    let gone = false, film: Film | undefined, stop = () => {};
    const still = calm(), s: Track = start(), tl = buildStory(s);
    tl.progress(1).progress(0);
    const isTall = window.innerWidth / window.innerHeight < 0.8; setTall(isTall);

    (async () => {
      const cv = canvas.current!;
      try { film = await createFilm(cv, (p) => gsap.to(load.current, { scaleX: p, duration: 0.6, ease: "power2.out" }), house.name.split(" ")[0]); } catch (e) { console.warn("film", e); film = undefined; }
      if (gone) return film?.dispose();
      setState(film ? "live" : "still"); film?.want(AHEAD[0]);
      gsap.to(load.current, { autoAlpha: 0, duration: 0.6, delay: 0.3 });
      const fall = [...bars.current!.children].filter((b) => (b as HTMLElement).offsetWidth);
      if (still) gsap.set(bars.current, { display: "none" });
      else gsap.fromTo(fall, { clipPath: "inset(0% 0% 0% 0%)" }, { clipPath: "inset(100% 0% 0% 0%)", duration: 0.55, stagger: 0.07, delay: 0.1, ease: "sine.inOut", onComplete: () => { gsap.set(bars.current, { display: "none" }); } });
      window.dispatchEvent(new Event("stage-open"));

      const els = CHAPTERS.map((n) => document.querySelector<HTMLElement>(`[data-chapter="${n}"]`)!), last = CHAPTERS.length - 1;
      const progress = CHAPTERS.map(() => 0), seen = CHAPTERS.map(() => false), triggers: ScrollTrigger[] = [];
      els.forEach((el, i) => triggers.push(
        ScrollTrigger.create({ trigger: el, start: i ? "top bottom" : "top top", end: "bottom bottom", onUpdate: (t) => { progress[i] = t.progress; }, onRefresh: (t) => { progress[i] = t.progress; } }),
        ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onToggle: (t) => { seen[i] = t.isActive; }, onRefresh: (t) => { seen[i] = t.isActive; } }),
        ScrollTrigger.create({ trigger: el, start: () => `top-=${window.innerHeight * 5} bottom`, onEnter: () => film?.want(AHEAD[i]) }),
      ));
      jumpTo.current = (t) => { const i = Math.min(last, Math.floor(t)), el = els[i], q = t - i, y = el.getBoundingClientRect().top + window.scrollY, h = el.offsetHeight, vh = window.innerHeight; site.to(i ? y - vh + q * h : y + q * (h - vh)); };

      const pointer = { x: 0, y: 0 }, glass = { x: 0.66, y: 0.42, r: 0, seen: false, opened: 0 }, look = { x: 0, y: 0 }, marks = gsap.utils.selector(root), q = (n: string) => marks(n)[0] as HTMLElement;
      const drawn = { first: q(".drawn-first"), ground: q(".drawn-ground") }, m = { site: q(".m-site"), layers: q(".m-axo"), levels: q(".m-levels"), climate: q(".m-climate") };
      let now = -1, W = 1, H = 1, held = -1, tone = "";
      const size = () => {
        if (gone || !root.current || !frame.current) return;
        film?.resize(); W = root.current!.clientWidth; H = root.current!.clientHeight;
        const a = isTall ? 9 / 16 : 16 / 9, w = Math.max(W, H * a); Object.assign(frame.current!.style, { width: `${w}px`, height: `${w / a}px`, left: `${(W - w) / 2}px`, top: `${(H - w / a) / 2}px` }); frame.current!.style.setProperty("--edge", `${share(0).toFixed(2)}%`);
      };
      function share(x: number) { const w = Math.max(W, H * (isTall ? 9 / 16 : 16 / 9)) * OVER; return ((x * W - (W - w) / 2) / w) * 100; } // a place on the screen, measured across the frame
      const show = (el: HTMLElement, v: number) => { el.style.setProperty("--p", v.toFixed(4)); el.style.visibility = v > 0.001 ? "visible" : "hidden"; };

      const tick = (secs: number, ms: number) => {
        if (gone || !frame.current || !strip.current || document.hidden || !seen.some(Boolean)) return;
        let t = 0; for (let i = 0; i < last; i++) t += progress[i];
        if (progress[last] > 0 || t >= END - 1e-6 && seen[last]) t = END + progress[last] + 0.0001;
        if (still) t = RESTS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
        // the camera has weight, except when it jumps between chapters out of sight
        const jump = now < 0 || still || Math.abs(t - now) > 1.2 || (t > END) !== (now > END);
        now = jump ? t : now + (t - now) * (1 - Math.exp(-Math.min(ms, 100) / 95)); if (Math.abs(t - now) < 0.00002) now = t;
        tl.time(Math.min(now, END));
        const ease = 1 - Math.exp(-Math.min(ms, 100) / 330); look.x += (pointer.x - look.x) * ease; look.y += (pointer.y - look.y) * ease;
        // the visitor's own movement, plus a slow breath so the picture never stands dead still
        const v = view(now, s, still ? [0, 0] : [look.x + 0.3 * Math.sin(secs * 0.31), -look.y + 0.3 * Math.sin(secs * 0.23 + 1)], isTall, daylight.hour);
        if (t > END && !daylight.held && !still) daylight.hour = 2 + gsap.utils.clamp(0, 1, (now - END - 0.42) / 0.4); // night falls as the page ends
        // a round window in the drawing shows the finished house. It wanders by itself until the mouse takes it
        if (now < 0.05 && !still) {
          glass.opened ||= secs; const open = gsap.utils.clamp(0, 1, (secs - glass.opened - 1.6) / 1.2), e = 1 - Math.exp(-Math.min(ms, 100) / 170), rest = isTall ? 0.24 : 0.13;
          const gx = glass.seen ? (pointer.x + 1) / 2 : (isTall ? 0.55 : 0.655) + 0.09 * Math.sin(secs * 0.42), gy = glass.seen ? (pointer.y + 1) / 2 : (isTall ? 0.5 : 0.47) + 0.07 * Math.sin(secs * 0.63 + 0.6);
          glass.x += (gx - glass.x) * e; glass.y += (gy - glass.y) * e; glass.r += (rest * (glass.seen ? 1.25 : 1) - glass.r) * e * 0.5;
          const clear = gsap.utils.clamp(0, 1, (glass.y - 0.05) / 0.12); // keep off the menu
          v.lens = [glass.x, glass.y, glass.r * clear * open * open * (3 - 2 * open) * s.lens];
        }
        // the mouse leans the real camera a little, along the path it already travels
        if (film) for (const p of [v.left, v.right]) if ((p.shot === "rise" && p.at < 0.9 && p.at > 0.03) || (p.shot === "axo" && s.layers < 0.01 && s.axo > 0.05)) p.at = Math.min(1, Math.max(0, p.at + (look.x + 1) * 0.16 * film.step(p.shot)));
        let lean = { x: 0, y: 0 };
        const paper = now > 0.9 && now < 5; // measured drawings hold still
        if (still) for (const p of [v.left, v.right]) if (p.life) Object.assign(p.life, { water: 0, mist: 0, fire: 0, dust: 0 });
        if (film) lean = film.draw(v, paper ? { x: 0, y: 0 } : pointer, secs);
        else { const p = v.split < 0.5 && v.fade > 0.5 ? v.right : v.left, n = SHOTS[p.shot][isTall ? 1 : 0], src = asset(`/film/${isTall ? "tall" : "wide"}/${p.shot}-${String(Math.round(p.at * (n - 1))).padStart(2, "0")}.webp`); if (photo.current && !photo.current.src.endsWith(src.replace(/^\./, ""))) photo.current.src = src; }
        frame.current!.style.transform = `scale(${OVER}) translate(${(-lean.x * 100).toFixed(3)}%,${(-lean.y * 100).toFixed(3)}%)`;

        let x = v.split;
        for (const k of ["first", "ground"] as const) {
          const lay = s[k], gone_ = now >= DRAWN[k].lift[0], out = gone_ ? s.cut[OVERS[k]] : 1, el = drawn[k], on = lay < 1 && out > 0;
          el.style.visibility = on ? "visible" : "hidden"; el.style.pointerEvents = on && lay < 0.02 && out > 0.98 ? "auto" : "none";
          if (on) { el.style.clipPath = `inset(0 ${(100 - share(out)).toFixed(3)}% 0 ${(lay <= 0 ? 0 : share(lay)).toFixed(3)}%)`; if (lay > 0) x = lay; }
        }
        show(m.site, s.site); show(m.layers, s.layers); show(m.levels, s.levels); show(m.climate, s.climate);
        if (line.current) { const on = x > 0.002 && x < 0.998; line.current.style.transform = `translate3d(${x * W}px,0,0)`; line.current.style.opacity = on ? "1" : "0"; line.current.style.background = now > 5.1 ? "#F4F1EA" : "#222222"; }

        const k = sheets.reduce((a, c, i) => (now >= c.from ? i : a), -1), up = k >= 0 && now < 4.945; strip.current!.dataset.up = String(up);
        if (k !== held) { held = k; if (k >= 0) setSheet(k); setRoom(null); }
        const next = onPaper(now) ? "clear" : "clear-dark"; if (next !== tone) { tone = next; els.forEach((el) => { el.dataset.tone = next; }); }
      };
      size(); gsap.ticker.add(tick);
      const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || still) return; glass.seen = true; pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; };
      const lost = (e: Event) => { e.preventDefault(); if (!gone) { film = undefined; setState("still"); } };
      cv.addEventListener("webglcontextlost", lost); const ro = new ResizeObserver(size); ro.observe(cv);
      window.addEventListener("pointermove", move, { passive: true });
      ScrollTrigger.refresh();
      stop = () => { gsap.ticker.remove(tick); triggers.forEach((t) => t.kill()); ro.disconnect(); cv.removeEventListener("webglcontextlost", lost); window.removeEventListener("pointermove", move); };
    })();
    return () => { gone = true; stop(); tl.kill(); film?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const c = sheets[sheet], v = tall ? FRAME.tall : FRAME.wide, fact = room ? [`${area(room.r)} m²`, room.name] : [c.fact, c.unit];
  const legend = c.id === "first" ? "f" : c.id === "ground" ? "g" : null;
  return (
    <div ref={root} className="fixed inset-0 h-[100lvh] overflow-hidden bg-char" data-house={state}>
      {/* The hair of scale keeps Chromium from dropping this layer when a solid section covers part of it */}
      <canvas ref={canvas} aria-hidden style={{ transform: "scale(1.0001)" }} className={`block h-full w-full transition-opacity duration-700 ${state === "live" ? "opacity-100" : "opacity-0"}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {state === "still" && <img ref={photo} src={asset(`/film/${tall ? "tall" : "wide"}/rise-00.webp`)} alt="Vesper House at dusk beside a lake, its glass gable glowing" className="absolute inset-0 h-full w-full object-cover" />}
      <div ref={frame} className="pointer-events-none absolute">
        <div className="drawn-first invisible absolute inset-0"><Plan floor="f" view={v} tall={tall} labels={tall ? "numbers" : "names"} sw={tall ? 0.07 : 0.045} onRoom={enter} room={room?.n ?? null} className="h-full w-full" /></div>
        <div className="drawn-ground invisible absolute inset-0"><Plan floor="g" view={v} tall={tall} labels={tall ? "numbers" : "names"} sw={tall ? 0.07 : 0.045} onRoom={enter} room={room?.n ?? null} className="h-full w-full" /></div>
        <SiteMarks tall={tall} /><AxoMarks tall={tall} /><SectionMarks tall={tall} />
      </div>
      <div ref={line} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-px opacity-0" />
      <div ref={load} aria-hidden className="absolute bottom-0 left-0 z-30 h-0.5 w-full origin-left scale-x-0 bg-char" />
      {/* Upright bars that fall away one after another when the first picture is ready */}
      <div ref={bars} aria-hidden className="pointer-events-none absolute inset-0 z-20 flex">{Array.from({ length: 10 }, (_, i) => <span key={i} className="-mr-px h-full flex-1 bg-white max-md:[&:nth-child(n+6)]:hidden" />)}</div>

      {/* The title strip of a drawing sheet. It names what you see and takes you to any other sheet */}
      <div ref={strip} data-up="false" className="sheet-strip absolute inset-x-0 bottom-[calc(100lvh-100svh)] z-20 grid border-t border-char bg-ivory text-char md:grid-cols-[minmax(0,1.1fr)_minmax(0,2.3fr)_minmax(0,1.1fr)_minmax(0,2.5fr)] [&>*]:px-[clamp(16px,1.7vw,32px)] [&>*]:py-[clamp(10px,1.7svh,18px)] md:[&>*+*]:border-l md:[&>*+*]:border-char">
        <div className="hidden md:block md:!pl-[clamp(20px,3.9vw,72px)]"><p className="font-semibold">{house.name}</p><p className="text-note text-graphite">{house.kind}</p></div>
        <div className="flex items-start justify-between gap-4 md:block" aria-live="polite">
          <div><p className="text-title">{c.title}</p><p className="max-w-[46ch] text-note text-graphite">{c.text}</p>
            {legend && tall && <p className="mt-1.5 text-note font-semibold">{room ? `${room.n}  ${room.name}, ${area(room.r)} m²` : "Tap a numbered room"}</p>}</div>
          {sheet < 3 && <North className="mt-1 h-9 w-9 shrink-0 md:hidden" />}
        </div>
        <div className="hidden items-center justify-between gap-3 md:flex"><div><p className="text-title tabular-nums">{fact[0]}</p><p className="text-note text-graphite">{fact[1]}</p></div>{sheet < 3 && <North className="h-10 w-10 shrink-0" />}</div>
        <nav aria-label="Drawings" className="flex flex-wrap items-center gap-x-5 max-md:hidden">
          {sheets.map((h, i) => h.tab && <button key={h.id} type="button" onClick={() => jumpTo.current(h.at)} aria-current={h.id === c.id || (h.tab === "Elevations" && c.id.startsWith("elev")) || undefined} className="min-h-7 text-note font-semibold text-graphite underline-offset-[5px] hover:text-char hover:underline aria-[current=true]:text-char aria-[current=true]:underline aria-[current=true]:decoration-2" data-i={i}>{h.tab}</button>)}
          <button type="button" onClick={() => jumpTo.current(5.17)} className="min-h-7 text-note font-semibold text-graphite underline-offset-[5px] hover:text-char hover:underline">Rooms</button>
        </nav>
      </div>
    </div>
  );
}
