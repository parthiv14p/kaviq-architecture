"use client";
import Lenis from "lenis";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type AnchorHTMLAttributes, type ReactNode } from "react";
import { asset } from "@/lib/asset";
import { calm, gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { url, usePathname, usePush } from "@/lib/router";
import { Header } from "./Header";
import { MotionNotice } from "./MotionChoice";

type Go = (href: string, cover?: string) => void;
type Site = { go: Go; onEnter: (run: () => void) => void; hold: (on: boolean) => void; /** glide to a height on the page */ to: (y: number) => void; /** run through the whole story by itself */ play: () => void };
const Ctx = createContext<Site>({ go: () => {}, onEnter: (r) => r(), hold: () => {}, to: () => {}, play: () => {} });
export const useSite = () => useContext(Ctx);

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname(), push = usePush();
  const lenis = useRef<Lenis | null>(null);
  const curtain = useRef<HTMLDivElement>(null), sheet = useRef<HTMLImageElement>(null);
  const trip = useRef<{ to: string; hash: string; cover?: string } | null>(null);
  const waiting = useRef<(() => void)[]>([]);
  const [, setTick] = useState(0);

  // smooth scrolling, in step with GSAP's clock. Touch swipes keep native inertia via syncTouch: false.
  useEffect(() => {
    history.scrollRestoration = "manual";
    if (calm()) return;
    const l = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      syncTouch: false,
      smoothKeyboard: true,
      wheelMultiplier: 1.15,
      autoRaf: false,
      respectReducedMotion: false,
    });
    lenis.current = l;
    l.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => l.raf(t * 1000);
    gsap.ticker.add(raf); gsap.ticker.lagSmoothing(0);
    return () => { gsap.ticker.remove(raf); l.destroy(); lenis.current = null; };
  }, []);

  const scrollTo = useCallback((hash: string, now = false) => {
    lenis.current?.resize(); // the page may just have changed length
    const el = hash ? document.getElementById(hash) : null;
    const y = el ? el.getBoundingClientRect().top + window.scrollY : 0;
    if (lenis.current) lenis.current.scrollTo(y, { immediate: now, force: true, duration: Math.min(2.4, 0.9 + Math.abs(y - window.scrollY) / 6000) });
    else window.scrollTo({ top: y, behavior: now || calm() ? "instant" : "smooth" });
    if (el && !now) { el.setAttribute("tabindex", "-1"); el.focus({ preventScroll: true }); }
  }, []);

  const go = useCallback<Go>((href, cover) => {
    const [to, hash = ""] = href.split("#");
    if (!to || to === path) return scrollTo(hash);
    if (trip.current) return;
    trip.current = { to, hash, cover };
    lenis.current?.stop();
    const c = curtain.current!, img = sheet.current!;
    img.style.display = cover ? "block" : "none";
    const leave = () => push(to);
    if (cover) img.src = asset(`/img/${cover}-ink.webp`);
    if (calm()) return leave();
    gsap.fromTo(c, { clipPath: "inset(0% 100% 0% 0%)", autoAlpha: 1 }, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.85, ease: "cut", onComplete: leave });
  }, [path, push, scrollTo]);

  // the new page is in place: put it at the top (or at its anchor) and lift the curtain
  useEffect(() => {
    const t = trip.current;
    if (!t) { const h = location.hash.slice(1); if (h && document.getElementById(h)) { const id = setTimeout(() => { ScrollTrigger.refresh(); scrollTo(h, true); }, 350); return () => clearTimeout(id); } return; }
    if (t.to !== path) return;
    const id = requestAnimationFrame(() => {
      lenis.current?.reset();
      lenis.current?.resize();
      ScrollTrigger.refresh();
      scrollTo(t.hash, true);
      document.getElementById("main")?.focus({ preventScroll: true });
      const c = curtain.current!;
      const open = () => { trip.current = null; lenis.current?.start(); setTick((n) => n + 1); waiting.current.splice(0).forEach((f) => f()); };
      if (calm()) { gsap.set(c, { autoAlpha: 0 }); return open(); }
      if (t.cover) { gsap.delayedCall(0.12, () => { gsap.set(c, { autoAlpha: 0 }); open(); }); return; }
      gsap.delayedCall(0.15, open);
      gsap.to(c, { clipPath: "inset(0% 0% 0% 100%)", duration: 0.85, delay: 0.12, ease: "cut", onComplete: () => { gsap.set(c, { autoAlpha: 0 }); } });
    });
    return () => cancelAnimationFrame(id);
  }, [path, scrollTo]);

  // when something opens and the page grows, every scroll position below it moves
  useEffect(() => {
    const el = document.getElementById("main")!; let h = el.offsetHeight, id = 0;
    const ro = new ResizeObserver(() => { clearTimeout(id); id = window.setTimeout(() => { if (Math.abs(el.offsetHeight - h) < 2 || trip.current) return; h = el.offsetHeight; lenis.current?.resize(); ScrollTrigger.refresh(); h = el.offsetHeight; }, 180); });
    ro.observe(el); return () => { clearTimeout(id); ro.disconnect(); };
  }, []);

  const onEnter = useCallback((run: () => void) => { if (trip.current) waiting.current.push(run); else run(); }, []);
  const hold = useCallback((on: boolean) => { if (on) lenis.current?.stop(); else lenis.current?.start(); }, []);

  const to = useCallback((y: number) => { if (lenis.current) lenis.current.scrollTo(y, { force: true, duration: Math.min(3.4, 1.1 + Math.abs(y - window.scrollY) / 7000) }); else window.scrollTo({ top: y, behavior: calm() ? "instant" : "smooth" }); }, []);

  // the story plays by itself at an even pace, until it ends or the visitor takes over
  const [playing, setPlaying] = useState(false), stopPlay = useRef<() => void>(() => {});
  const play = useCallback(() => {
    const end = document.querySelector<HTMLElement>('[data-chapter="rooms"]'); if (!end || calm()) return;
    stopPlay.current(); const o = { y: window.scrollY }, last = end.getBoundingClientRect().bottom + window.scrollY - window.innerHeight, dist = last - o.y; if (dist < 50) return;
    const tw = gsap.to(o, { y: last, duration: (dist / window.innerHeight) * 1.7, ease: "none", onUpdate: () => { if (lenis.current) lenis.current.scrollTo(o.y, { immediate: true, force: true }); else window.scrollTo(0, o.y); }, onComplete: () => stopPlay.current() });
    const kinds = ["wheel", "touchstart", "pointerdown", "keydown"], halt = () => stopPlay.current(), late = setTimeout(() => kinds.forEach((k) => window.addEventListener(k, halt, { passive: true })), 60);
    stopPlay.current = () => { clearTimeout(late); tw.kill(); kinds.forEach((k) => window.removeEventListener(k, halt)); stopPlay.current = () => {}; setPlaying(false); };
    setPlaying(true);
  }, []);
  useEffect(() => () => stopPlay.current(), [path]);

  return (
    <Ctx.Provider value={{ go, onEnter, hold, to, play }}>
      <a href="#main" onClick={(e) => { e.preventDefault(); document.getElementById("main")?.focus(); }} className="fixed left-4 top-4 z-[120] -translate-y-24 bg-char px-5 py-3 text-ivory focus:translate-y-0">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Pointer />
      {playing && <button type="button" autoFocus onClick={() => stopPlay.current()} className="btn btn-inv fixed right-[clamp(20px,3.9vw,72px)] top-4 z-[60]">Stop the film</button>}
      <MotionNotice />
      <div ref={curtain} aria-hidden className="pointer-events-auto invisible fixed inset-0 z-[100] bg-char" style={{ clipPath: "inset(0% 100% 0% 0%)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img ref={sheet} alt="" className="absolute inset-0 hidden h-full w-full object-cover" />
      </div>
    </Ctx.Provider>
  );
}

/** A link that travels with the cut. `cover` names a project whose drawing carries over to the next page. */
export function A({ href, cover, onClick, ...rest }: { href: string; cover?: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  const { go } = useSite();
  return <a {...rest} href={url(href)} onClick={(e) => { onClick?.(e); if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button) return; e.preventDefault(); go(href, cover); }} />;
}

/** A small label that follows the mouse over things that open. */
function Pointer() {
  const el = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState("");
  useGSAP(() => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches || calm()) return;
    const x = gsap.quickTo(el.current, "x", { duration: 0.45, ease: "power3" }), y = gsap.quickTo(el.current, "y", { duration: 0.45, ease: "power3" });
    let on = "";
    const look = (t: EventTarget | null) => {
      const l = (t instanceof Element ? t.closest<HTMLElement>("[data-cursor]")?.dataset.cursor : "") ?? "";
      if (l === on) return; on = l; if (l) setLabel(l);
      gsap.to(el.current, { scale: l ? 1 : 0, duration: 0.45, ease: "cut", overwrite: "auto" });
    };
    gsap.set(el.current, { xPercent: -50, yPercent: -50, scale: 0 });
    const move = (e: PointerEvent) => { x(e.clientX); y(e.clientY); look(e.target); };
    const out = () => look(null);
    window.addEventListener("pointermove", move, { passive: true }); document.addEventListener("pointerleave", out); window.addEventListener("click", out);
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", out); window.removeEventListener("click", out); };
  });
  return <div ref={el} aria-hidden className="pointer-events-none fixed left-0 top-0 z-[80] grid h-24 w-24 scale-0 place-items-center rounded-full bg-char text-note font-semibold text-ivory">{label}</div>;
}
