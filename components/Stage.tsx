"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { asset } from "@/lib/asset";
import { BRAND } from "@/lib/brand";
import { createFilm, OVER, SHOTS, type Film, type Shot, type View } from "@/lib/film";
import { computeSolar } from "@/lib/heliodon";
import { area, house, sheets, type Room } from "@/lib/house";
import { calm, gsap, ScrollTrigger } from "@/lib/motion";
import { daylight } from "@/lib/daylight";
import { isSoundOn, playSheetTick, updateSpatialAudio } from "@/lib/sound";
import { buildStory, CHAPTERS, DRAWN, END, onPaper, RESTS, SCENES, start, view, type Track } from "@/lib/story";
import { FRAME, North, Plan } from "./Drawings";
import { AxoMarks, SectionMarks, SiteMarks } from "./Marks";
import { useSite } from "./Shell";

/** The scene that takes each drawing away. */
const OVERS = { first: SCENES.findIndex((c) => c.shot === "plan1"), ground: SCENES.findIndex((c) => c.shot === "axo") };
/** Pictures to fetch once a chapter comes near. */
const AHEAD: Shot[][] = [["build", "rise"], ["plan2", "plan1"], ["axo"], ["ink0", "elev0", "ink1", "elev1", "ink2", "elev2", "ink3", "elev3"], ["sec"], ["walk0", "walk1", "walk3", "walk2"], ["day"]];

/** Maps plan room numbers to matching interior room preview + walkthrough stop */
function roomPreviewInfo(n: number): { img: string; label: string; at: number } {
  if ([3, 4, 5].includes(n)) return { img: "int1-00", label: "Table · Kitchen & Dining", at: 5.46 };
  if ([6, 7, 15].includes(n)) return { img: "int3-00", label: "Court · Pool & Tree", at: 5.72 };
  if ([19, 20, 21, 22, 23, 24].includes(n)) return { img: "int2-00", label: "Rest · Main Bedroom", at: 5.93 };
  return { img: "int0-00", label: "Hall · Double-Height Hearth", at: 5.18 };
}

/**
 * The film behind the page. One GSAP timeline holds the whole story; each chapter of the page
 * adds its own scroll progress to the timeline's clock. Drawings are laid over the film in the same frame.
 */
export function Stage({ onLoadProgress }: { onLoadProgress?: (pct: number, ready: boolean) => void }) {
  const root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), line = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null);
  const lensOverlay = useRef<HTMLDivElement>(null);
  const lastViewRef = useRef<{ v: View; pointer: { x: number; y: number }; secs: number } | null>(null);
  const load = useRef<HTMLDivElement>(null), bars = useRef<HTMLDivElement>(null), strip = useRef<HTMLDivElement>(null), photo = useRef<HTMLImageElement>(null), jumpTo = useRef<(t: number) => void>(() => {});
  const [state, setState] = useState<"loading" | "live" | "still">("loading"), [tall, setTall] = useState(false);
  const [sheet, setSheet] = useState(0), [room, setRoom] = useState<Room | null>(null), [pinnedRoom, setPinnedRoom] = useState<Room | null>(null);
  const [solarHour, setSolarHour] = useState(14.5);
  const site = useSite();

  const enter = useCallback((r: Room | null) => {
    setRoom(r);
  }, []);

  const pickRoom = useCallback((r: Room) => {
    playSheetTick(0.8);
    setPinnedRoom(r);
  }, []);

  useEffect(() => {
    let gone = false, film: Film | undefined, stop = () => {};
    const still = calm(), s: Track = start(), tl = buildStory(s);
    tl.progress(1).progress(0);
    const isTall = window.innerWidth / window.innerHeight < 0.8; setTall(isTall);

    (async () => {
      const cv = canvas.current!;
      try { film = await createFilm(cv, (p) => onLoadProgress?.(p, false), house.name.split(" ")[0]); } catch (e) { console.warn("film", e); film = undefined; }
      if (gone) return film?.dispose();
      setState(film ? "live" : "still"); film?.want(AHEAD[0]);
      onLoadProgress?.(1, true);

      const els = CHAPTERS.map((n) => document.querySelector<HTMLElement>(`[data-chapter="${n}"]`)!), last = CHAPTERS.length - 1;
      const progress = CHAPTERS.map(() => 0), seen = CHAPTERS.map(() => false), triggers: ScrollTrigger[] = [];
      els.forEach((el, i) => triggers.push(
        ScrollTrigger.create({ trigger: el, start: i ? "top bottom" : "top top", end: "bottom bottom", onUpdate: (t) => { progress[i] = t.progress; }, onRefresh: (t) => { progress[i] = t.progress; } }),
        ScrollTrigger.create({ trigger: el, start: "top bottom", end: "bottom top", onToggle: (t) => { seen[i] = t.isActive; }, onRefresh: (t) => { seen[i] = t.isActive; } }),
        ScrollTrigger.create({ trigger: el, start: () => `top-=${window.innerHeight * 5} bottom`, onEnter: () => film?.want(AHEAD[i]) }),
      ));
      jumpTo.current = (t) => { const i = Math.min(last, Math.floor(t)), el = els[i], q = t - i, y = el.getBoundingClientRect().top + window.scrollY, h = el.offsetHeight, vh = window.innerHeight; site.to(i ? y - vh + q * h : y + q * (h - vh)); };

      const pointer = { x: 0, y: 0 }, prevPointer = { x: 0, y: 0 }, glass = { x: 0.66, y: 0.42, r: 0, seen: false, opened: 0 }, look = { x: 0, y: 0 }, marks = gsap.utils.selector(root), q = (n: string) => marks(n)[0] as HTMLElement;
      const drawn = { first: q(".drawn-first"), ground: q(".drawn-ground") }, m = { site: q(".m-site"), layers: q(".m-axo"), levels: q(".m-levels"), climate: q(".m-climate") };
      let now = -1, W = 1, H = 1, held = -1, tone = "";
      const size = () => {
        if (gone || !root.current || !frame.current) return;
        film?.resize(); W = root.current!.clientWidth; H = root.current!.clientHeight;
        const a = isTall ? 9 / 16 : 16 / 9, w = Math.max(W, H * a); Object.assign(frame.current!.style, { width: `${w}px`, height: `${w / a}px`, left: `${(W - w) / 2}px`, top: `${(H - w / a) / 2}px` }); frame.current!.style.setProperty("--edge", `${share(0).toFixed(2)}%`);
      };
      function share(x: number) { const w = Math.max(W, H * (isTall ? 9 / 16 : 16 / 9)) * OVER; return ((x * W - (W - w) / 2) / w) * 100; }
      const show = (el: HTMLElement, v: number) => { el.style.setProperty("--p", v.toFixed(4)); el.style.visibility = v > 0.001 ? "visible" : "hidden"; };

      const tick = (secs: number, ms: number) => {
        if (gone || !frame.current || !strip.current || document.hidden || !seen.some(Boolean)) return;
        let t = 0; for (let i = 0; i < last; i++) t += progress[i];
        if (progress[last] > 0 || t >= END - 1e-6 && seen[last]) t = END + progress[last] + 0.0001;
        if (still) t = RESTS.reduce((a, b) => (Math.abs(b - t) < Math.abs(a - t) ? b : a));
        const jump = now < 0 || still || Math.abs(t - now) > 1.2 || (t > END) !== (now > END);
        now = jump ? t : now + (t - now) * (1 - Math.exp(-Math.min(ms, 100) / 95)); if (Math.abs(t - now) < 0.00002) now = t;
        tl.time(Math.min(now, END));
        const ease = 1 - Math.exp(-Math.min(ms, 100) / 330); look.x += (pointer.x - look.x) * ease; look.y += (pointer.y - look.y) * ease;
        const v = view(now, s, still ? [0, 0] : [look.x + 0.3 * Math.sin(secs * 0.31), -look.y + 0.3 * Math.sin(secs * 0.23 + 1)], isTall, daylight.hour, daylight.weather);
        if (t > END && !daylight.held && !still) daylight.hour = 2 + gsap.utils.clamp(0, 1, (now - END - 0.42) / 0.4);

        if (now < 0.05 && !still) {
          glass.opened ||= secs; const open = gsap.utils.clamp(0, 1, (secs - glass.opened - 1.6) / 1.2), e = 1 - Math.exp(-Math.min(ms, 100) / 170), rest = isTall ? 0.24 : 0.13;
          const gx = glass.seen ? (pointer.x + 1) / 2 : (isTall ? 0.55 : 0.655) + 0.09 * Math.sin(secs * 0.42), gy = glass.seen ? (pointer.y + 1) / 2 : (isTall ? 0.5 : 0.47) + 0.07 * Math.sin(secs * 0.63 + 0.6);
          glass.x += (gx - glass.x) * e; glass.y += (gy - glass.y) * e; glass.r += (rest * (glass.seen ? 1.25 : 1) - glass.r) * e * 0.5;
          const clear = gsap.utils.clamp(0, 1, (glass.y - 0.05) / 0.12);
          v.lens = [glass.x, glass.y, glass.r * clear * open * open * (3 - 2 * open) * s.lens];
        }

        if (lensOverlay.current) {
          const rad = v.lens?.[2] ?? 0;
          if (rad > 0.008 && now < 0.05) {
            const px = v.lens![0] * W;
            const py = v.lens![1] * H;
            const sizePx = Math.max(40, rad * W * 1.85);
            lensOverlay.current.style.opacity = String(Math.min(1, (rad - 0.008) / 0.04));
            lensOverlay.current.style.width = `${sizePx}px`;
            lensOverlay.current.style.height = `${sizePx}px`;
            lensOverlay.current.style.transform = `translate3d(${(px - sizePx / 2).toFixed(1)}px, ${(py - sizePx / 2).toFixed(1)}px, 0)`;
          } else {
            lensOverlay.current.style.opacity = "0";
          }
        }

        if (film) for (const p of [v.left, v.right]) if ((p.shot === "rise" && p.at < 0.9 && p.at > 0.03) || (p.shot === "axo" && s.layers < 0.01 && s.axo > 0.05)) p.at = Math.min(1, Math.max(0, p.at + (look.x + 1) * 0.16 * film.step(p.shot)));
        let lean = { x: 0, y: 0 };
        const paper = now > 0.9 && now < 5;
        lastViewRef.current = { v, pointer: paper ? { x: 0, y: 0 } : pointer, secs };
        if (still) for (const p of [v.left, v.right]) if (p.life) Object.assign(p.life, { water: 0, mist: 0, fire: 0, dust: 0, rain: 0 });
        if (film) lean = film.draw(v, paper ? { x: 0, y: 0 } : pointer, secs);
        else { const p = v.split < 0.5 && v.fade > 0.5 ? v.right : v.left, n = SHOTS[p.shot][isTall ? 1 : 0], src = asset(`/film/${isTall ? "tall" : "wide"}/${p.shot}-${String(Math.round(p.at * (n - 1))).padStart(2, "0")}.webp`); if (photo.current && !photo.current.src.endsWith(src.replace(/^\./, ""))) photo.current.src = src; }
        frame.current!.style.transform = `scale(${OVER}) translate3d(${(-lean.x * 100).toFixed(3)}%,${(-lean.y * 100).toFixed(3)}%,0)`;

        if (isSoundOn()) {
          const pSpeed = Math.hypot(pointer.x - prevPointer.x, pointer.y - prevPointer.y) / Math.max(0.008, ms / 1000);
          prevPointer.x = pointer.x; prevPointer.y = pointer.y;
          const activeLife = v.right.life ?? v.left.life;
          updateSpatialAudio({
            t: now,
            pointerSpeed: pSpeed,
            fire: activeLife?.fire ?? 0,
            water: activeLife?.water ?? 0,
            mist: activeLife?.mist ?? 0,
            rain: activeLife?.rain ?? 0,
          });
        }

        let x = v.split;
        for (const k of ["first", "ground"] as const) {
          const lay = s[k], gone_ = now >= DRAWN[k].lift[0], out = gone_ ? s.cut[OVERS[k]] : 1, el = drawn[k], on = lay < 1 && out > 0;
          el.style.visibility = on ? "visible" : "hidden"; el.style.pointerEvents = on && lay < 0.02 && out > 0.98 ? "auto" : "none";
          if (on) { el.style.clipPath = `inset(0 ${(100 - share(out)).toFixed(3)}% 0 ${(lay <= 0 ? 0 : share(lay)).toFixed(3)}%)`; if (lay > 0) x = lay; }
        }
        show(m.site, s.site); show(m.layers, s.layers); show(m.levels, s.levels); show(m.climate, s.climate);
        if (line.current) { const on = x > 0.002 && x < 0.998; line.current.style.transform = `translate3d(${x * W}px,0,0)`; line.current.style.opacity = on ? "1" : "0"; line.current.style.background = now > 5.1 ? "#F4F1EA" : "#222222"; }

        const k = sheets.reduce((a, c, i) => (now >= c.from ? i : a), -1), up = k >= 0 && now < 4.945; strip.current!.dataset.up = String(up);
        if (k !== held) {
          if (held >= 0 && k >= 0) playSheetTick(0.65);
          held = k; if (k >= 0) setSheet(k); setRoom(null);
          if (k > 2 || k < 1) setPinnedRoom(null);
        }
        const next = onPaper(now) ? "clear" : "clear-dark"; if (next !== tone) { tone = next; els.forEach((el) => { el.dataset.tone = next; }); }
      };
      size(); gsap.ticker.add(tick);
      const move = (e: PointerEvent) => { if (e.pointerType !== "mouse" || still) return; glass.seen = true; pointer.x = (e.clientX / innerWidth) * 2 - 1; pointer.y = (e.clientY / innerHeight) * 2 - 1; };
      const lost = (e: Event) => { e.preventDefault(); if (!gone) { film = undefined; setState("still"); } };
      const save4k = () => {
        if (!film || !lastViewRef.current) return;
        trackEvent("save_4k_plate", { sheet });
        const { v, pointer: pt, secs } = lastViewRef.current;
        const url = film.capture4K(v, pt, secs);
        const a = document.createElement("a");
        a.href = url;
        a.download = BRAND.featured.plateFilename;
        a.click();
      };
      window.addEventListener("film-capture-4k", save4k);
      cv.addEventListener("webglcontextlost", lost); const ro = new ResizeObserver(size); ro.observe(cv);
      window.addEventListener("pointermove", move, { passive: true });
      ScrollTrigger.refresh();
      stop = () => { gsap.ticker.remove(tick); triggers.forEach((t) => t.kill()); ro.disconnect(); cv.removeEventListener("webglcontextlost", lost); window.removeEventListener("pointermove", move); window.removeEventListener("film-capture-4k", save4k); };
    })();
    return () => { gone = true; stop(); tl.kill(); film?.dispose(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const c = sheets[sheet], v = tall ? FRAME.tall : FRAME.wide, fact = room ? [`${area(room.r)} m²`, room.name] : [c.fact, c.unit];
  const legend = c.id === "first" ? "f" : c.id === "ground" ? "g" : null;
  const solar = computeSolar(solarHour);
  const showHeliodon = sheet >= 0 && sheet <= 2;
  const preview = pinnedRoom ? roomPreviewInfo(pinnedRoom.n) : null;

  return (
    <div ref={root} className="fixed inset-0 h-[100lvh] overflow-hidden bg-char" data-house={state}>
      <canvas ref={canvas} aria-hidden style={{ transform: "scale(1.0001)" }} className={`block h-full w-full transition-opacity duration-700 ${state === "live" ? "opacity-100" : "opacity-0"}`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {state === "still" && <img ref={photo} src={asset(`/film/${tall ? "tall" : "wide"}/rise-00.webp`)} alt={`${house.name} at dusk beside a lake, its glass gable glowing`} className="absolute inset-0 h-full w-full object-cover" />}
      <div ref={frame} className="pointer-events-none absolute will-change-transform">
        <div className="drawn-first invisible absolute inset-0"><Plan floor="f" view={v} tall={tall} labels={tall ? "numbers" : "names"} sw={tall ? 0.07 : 0.045} onRoom={enter} onPickRoom={pickRoom} room={room?.n ?? pinnedRoom?.n ?? null} solarHour={solarHour} className="h-full w-full" /></div>
        <div className="drawn-ground invisible absolute inset-0"><Plan floor="g" view={v} tall={tall} labels={tall ? "numbers" : "names"} sw={tall ? 0.07 : 0.045} onRoom={enter} onPickRoom={pickRoom} room={room?.n ?? pinnedRoom?.n ?? null} solarHour={solarHour} className="h-full w-full" /></div>
        <SiteMarks tall={tall} solarHour={solarHour} /><AxoMarks tall={tall} /><SectionMarks tall={tall} />
      </div>

      {/* Drafting crosshair lens HUD over opening pencil drawing */}
      <div ref={lensOverlay} aria-hidden className="pointer-events-none fixed left-0 top-0 z-10 opacity-0 transition-opacity duration-200 will-change-transform" style={{ width: 240, height: 240 }}>
        <svg viewBox="0 0 100 100" className="h-full w-full text-char/65">
          <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" strokeWidth="0.45" strokeDasharray="2 2" />
          <line x1="50" y1="0" x2="50" y2="14" stroke="currentColor" strokeWidth="0.55" />
          <line x1="50" y1="86" x2="50" y2="100" stroke="currentColor" strokeWidth="0.55" />
          <line x1="0" y1="50" x2="14" y2="50" stroke="currentColor" strokeWidth="0.55" />
          <line x1="86" y1="50" x2="100" y2="50" stroke="currentColor" strokeWidth="0.55" />
        </svg>
        <span className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-ivory/80 px-1.5 py-0.5 font-mono text-[10px] tracking-[0.08em] text-char backdrop-blur-sm">
          {BRAND.featured.elevationTag} · {BRAND.featured.name.toUpperCase()}
        </span>
      </div>

      {/* Click-a-room interior peek card on floor plans */}
      {preview && pinnedRoom && (
        <div className="pointer-events-auto absolute bottom-[126px] right-[clamp(16px,3.9vw,72px)] z-30 w-[min(20rem,calc(100vw-32px))] border border-char bg-ivory p-3 text-char shadow-2xl">
          <div className="flex items-start justify-between gap-2 pb-2">
            <div>
              <p className="font-mono text-[0.7rem] uppercase tracking-[0.07em] text-graphite">Room {pinnedRoom.n} · {area(pinnedRoom.r)} m²</p>
              <p className="font-semibold leading-tight">{pinnedRoom.name}</p>
            </div>
            <button type="button" onClick={() => setPinnedRoom(null)} aria-label="Close room preview" className="px-1.5 font-mono text-xs text-graphite hover:text-char">×</button>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={asset(`/film/wide/${preview.img}.webp`)} alt={preview.label} className="aspect-[16/9] w-full object-cover" />
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-[0.78rem] text-graphite">{preview.label}</span>
            <button type="button" onClick={() => { setPinnedRoom(null); playSheetTick(0.8); jumpTo.current(preview.at); }} className="shrink-0 font-semibold underline underline-offset-4">Walk inside →</button>
          </div>
        </div>
      )}

      <div ref={line} aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-px opacity-0" />
      <div ref={load} aria-hidden className="hidden" />
      <div ref={bars} aria-hidden className="hidden" />

      {/* The title strip of a drawing sheet + Heliodon solar simulator + mobile sheet tabs */}
      <div ref={strip} data-up="false" className="sheet-strip absolute inset-x-0 bottom-[calc(100lvh-100svh)] z-20 border-t border-char bg-ivory text-char">
        {showHeliodon && (
          <div className="gutter flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-b border-char/20 bg-white/80 py-1.5 text-[0.78rem]">
            <div className="flex items-center gap-3 font-mono text-[0.72rem] tracking-[0.06em]">
              <span className="font-semibold text-clay">HELIODON</span>
              <span>{solar.clock} · {solar.phase}</span>
              <span className="text-graphite max-sm:hidden">AZIMUTH {solar.azimuthDeg}° · ALT {solar.altitudeDeg}° · EQUINOX</span>
            </div>
            <div className="flex items-center gap-3">
              <label htmlFor="heliodon-range" className="font-mono text-[0.68rem] uppercase tracking-[0.06em] text-graphite">Sun</label>
              <input
                id="heliodon-range"
                type="range"
                min={6}
                max={20}
                step={0.1}
                value={solarHour}
                onChange={(e) => setSolarHour(Number(e.target.value))}
                aria-label="Simulate sun angle and cast shadows"
                className="h-1 w-32 cursor-ew-resize accent-char sm:w-44"
              />
            </div>
          </div>
        )}
        <div className="grid md:grid-cols-[minmax(0,1.1fr)_minmax(0,2.3fr)_minmax(0,1.1fr)_minmax(0,2.5fr)] [&>*]:px-[clamp(16px,1.7vw,32px)] [&>*]:py-[clamp(10px,1.5svh,16px)] md:[&>*+*]:border-l md:[&>*+*]:border-char">
          <div className="hidden md:block md:!pl-[clamp(20px,3.9vw,72px)]"><p className="font-semibold">{house.name}</p><p className="text-note text-graphite">{house.kind}</p></div>
          <div className="flex items-start justify-between gap-4 md:block" aria-live="polite">
            <div><p className="text-title">{c.title}</p><p className="max-w-[46ch] text-note text-graphite">{c.text}</p>
              {legend && (
                <p className="mt-1 text-note font-semibold text-graphite">
                  {room ? (
                    <button type="button" onClick={() => pickRoom(room)} className="text-char underline underline-offset-4">
                      {room.n} {room.name} ({area(room.r)} m²) — Click to preview room
                    </button>
                  ) : (
                    <span>{tall ? "Tap a numbered room" : "Hover or click a room for interior view"}</span>
                  )}
                </p>
              )}
            </div>
            {sheet < 3 && <North className="mt-1 h-9 w-9 shrink-0 md:hidden" />}
          </div>
          <div className="hidden items-center justify-between gap-3 md:flex"><div><p className="text-title tabular-nums">{fact[0]}</p><p className="text-note text-graphite">{fact[1]}</p></div>{sheet < 3 && <North className="h-10 w-10 shrink-0" />}</div>
          <nav aria-label="Drawings" className="flex flex-wrap items-center gap-x-5 max-md:hidden">
            {sheets.map((h, i) => h.tab && <button key={h.id} type="button" onClick={() => { playSheetTick(0.7); jumpTo.current(h.at); }} aria-current={h.id === c.id || (h.tab === "Elevations" && c.id.startsWith("elev")) || undefined} className="min-h-7 text-note font-semibold text-graphite underline-offset-[5px] hover:text-char hover:underline aria-[current=true]:text-char aria-[current=true]:underline aria-[current=true]:decoration-2" data-i={i}>{h.tab}</button>)}
            <button type="button" onClick={() => { playSheetTick(0.7); jumpTo.current(5.17); }} className="min-h-7 text-note font-semibold text-graphite underline-offset-[5px] hover:text-char hover:underline">Rooms</button>
          </nav>
          <nav aria-label="Drawings mobile" className="flex items-center gap-3 overflow-x-auto border-t border-char/15 !py-2 md:hidden">
            {sheets.map((h) => h.tab && <button key={h.id} type="button" onClick={() => { playSheetTick(0.7); jumpTo.current(h.at); }} aria-current={h.id === c.id || (h.tab === "Elevations" && c.id.startsWith("elev")) || undefined} className="shrink-0 whitespace-nowrap font-mono text-[0.72rem] uppercase tracking-[0.05em] text-graphite aria-[current=true]:font-semibold aria-[current=true]:text-char aria-[current=true]:underline aria-[current=true]:underline-offset-4">{h.tab}</button>)}
            <button type="button" onClick={() => { playSheetTick(0.7); jumpTo.current(5.17); }} className="shrink-0 whitespace-nowrap font-mono text-[0.72rem] uppercase tracking-[0.05em] text-graphite">Rooms</button>
          </nav>
        </div>
      </div>
    </div>
  );
}
