"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { playSheetTick } from "@/lib/sound";
import { useSite } from "./Shell";

export type RulerStop = {
  id: string;
  label: string;
  scale: string;
  /** Selector to scroll to when clicked */
  target: string;
  /** Optional normalized progress inside target element (0..1) */
  progress?: number;
};

export const RULER_STOPS: RulerStop[] = [
  { id: "hero", label: "Drawing & Lens", scale: "1:200", target: '[data-chapter="hero"]', progress: 0 },
  { id: "site", label: "Site Plan", scale: "1:500", target: '[data-chapter="plans"]', progress: 0.12 },
  { id: "first", label: "First Floor", scale: "1:100", target: '[data-chapter="plans"]', progress: 0.50 },
  { id: "ground", label: "Ground Floor", scale: "1:100", target: '[data-chapter="plans"]', progress: 0.86 },
  { id: "axo", label: "Exploded View", scale: "1:100", target: '[data-chapter="axo"]', progress: 0.90 },
  { id: "elev", label: "Elevations", scale: "1:100", target: '[data-chapter="elevations"]', progress: 0.19 },
  { id: "sec", label: "Thermal Section", scale: "1:50", target: '[data-chapter="section"]', progress: 0.68 },
  { id: "rooms", label: "Interior Rooms", scale: "1:1", target: '[data-chapter="rooms"]', progress: 0.18 },
  { id: "moves", label: "Four Moves", scale: "1:250", target: "#studio", progress: 0.4 },
  { id: "materials", label: "Five Materials", scale: "1:10", target: "#materials-section", progress: 0 },
  { id: "eaves", label: "Eaves Detail", scale: "1:5", target: "#eaves-section", progress: 0.5 },
  { id: "board", label: "A1 Board", scale: "A1", target: "#board", progress: 0.92 },
  { id: "projects", label: "Sample Works", scale: "INDEX", target: "#projects", progress: 0 },
  { id: "closing", label: "Daylight Study", scale: "SOLAR", target: '[data-chapter="closing"]', progress: 0.5 },
];

/**
 * Dynamic architectural metric scale bar on the right edge (desktop) and compact sheet index pill (mobile).
 * Uses imperative DOM transforms for the live scale cursor so scrolling causes zero React re-renders.
 */
export function ScaleRuler() {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [pinnedOpen, setPinnedOpen] = useState(false);
  const open = hoverOpen || pinnedOpen;
  const [active, setActive] = useState(0);
  const [dark, setDark] = useState(false);
  const needle = useRef<HTMLDivElement>(null);
  const scaleTag = useRef<HTMLSpanElement>(null);
  const { to } = useSite();

  useEffect(() => {
    let lastActive = -1, lastDark = false;
    const tick = () => {
      const doc = document.documentElement;
      const maxY = Math.max(1, doc.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const pct = Math.min(1, Math.max(0, y / maxY));
      if (needle.current) needle.current.style.transform = `translate3d(0, ${(pct * 100).toFixed(2)}%, 0)`;

      // Determine nearest active stop using exact chapter scroll coordinates
      let idx = 0;
      const vh = window.innerHeight;
      for (let i = 0; i < RULER_STOPS.length; i++) {
        const s = RULER_STOPS[i];
        const el = document.querySelector<HTMLElement>(s.target);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const isStoryChapter = s.target.startsWith("[data-chapter=") && s.target !== '[data-chapter="hero"]';
        const anchorTop = isStoryChapter
          ? r.top - vh + (s.progress ?? 0) * el.offsetHeight
          : r.top + (s.progress ?? 0) * Math.max(0, el.offsetHeight - vh);
        if (anchorTop <= vh * 0.25) idx = i;
      }
      if (idx !== lastActive) {
        lastActive = idx;
        setActive(idx);
        if (scaleTag.current) scaleTag.current.textContent = RULER_STOPS[idx].scale;
      }

      // Match theme contrast to current section
      let isDark = false;
      const midY = vh * 0.45;
      document.querySelectorAll<HTMLElement>("[data-tone]").forEach((s) => {
        const r = s.getBoundingClientRect();
        if (r.top <= midY && r.bottom > midY) {
          const t = s.dataset.tone;
          isDark = t === "char" || t === "clear-dark";
        }
      });
      if (isDark !== lastDark) {
        lastDark = isDark;
        setDark(isDark);
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, []);

  const jump = (s: RulerStop) => {
    const el = document.querySelector<HTMLElement>(s.target);
    if (!el) return;
    playSheetTick(0.8);
    const y = el.getBoundingClientRect().top + window.scrollY;
    const h = el.offsetHeight;
    const vh = window.innerHeight;
    const targetY = s.target.startsWith("[data-chapter=") && s.target !== '[data-chapter="hero"]'
      ? y - vh + (s.progress ?? 0) * h
      : y + (s.progress ?? 0) * Math.max(0, h - vh);
    to(Math.max(0, targetY));
    setHoverOpen(false);
    setPinnedOpen(false);
  };

  const cur = RULER_STOPS[active] ?? RULER_STOPS[0];

  return (
    <>
      {/* Desktop right-edge drafting ruler */}
      <aside
        aria-label="Architectural scale navigation"
        onMouseEnter={() => setHoverOpen(true)}
        onMouseLeave={() => setHoverOpen(false)}
        className={`fixed right-3 top-1/2 z-40 hidden -translate-y-1/2 select-none items-center gap-2 md:flex ${dark ? "text-ivory" : "text-char"}`}
      >
        {open && (
          <div className="w-56 border border-char/25 bg-ivory/92 p-3 text-char shadow-[0_12px_36px_rgba(0,0,0,0.14)] backdrop-blur-md">
            <div className="mb-2 flex items-center justify-between border-b border-char/20 pb-1.5 font-mono text-[0.68rem] uppercase tracking-[0.08em] text-graphite">
              <span>Architectural Index</span>
              <span>{cur.scale}</span>
            </div>
            <ul className="grid max-h-[68svh] gap-0.5 overflow-y-auto">
              {RULER_STOPS.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => jump(s)}
                    className={`flex w-full items-center justify-between px-2 py-1 text-left text-[0.78rem] transition-colors hover:bg-char hover:text-ivory ${i === active ? "bg-char/10 font-semibold" : "text-graphite"}`}
                  >
                    <span>{s.label}</span>
                    <span className="font-mono text-[0.66rem] opacity-70">{s.scale}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <button
          type="button"
          onClick={() => setPinnedOpen((o) => !o)}
          aria-expanded={open}
          aria-label="Toggle architectural scale index"
          className="group relative flex h-[44svh] w-7 flex-col items-end justify-between py-1 transition-opacity"
        >
          <span ref={scaleTag} className="font-mono text-[0.64rem] tracking-[0.06em] opacity-75 group-hover:opacity-100">
            {cur.scale}
          </span>
          <div className="relative my-2 w-4 flex-1">
            <div className="absolute inset-y-0 right-0 flex flex-col justify-between">
              {Array.from({ length: 21 }, (_, i) => (
                <span
                  key={i}
                  className="block h-px bg-current transition-all"
                  style={{ width: i % 5 === 0 ? 12 : 6, opacity: i % 5 === 0 ? 0.65 : 0.28 }}
                />
              ))}
            </div>
            <div ref={needle} className="absolute inset-0">
              <span className="absolute right-0 top-0 h-[2px] w-4 -translate-y-1/2 bg-clay shadow-[0_0_8px_rgba(155,58,36,0.65)]" />
            </div>
          </div>
          <span className="font-mono text-[0.6rem] tracking-[0.05em] opacity-60">INDEX</span>
        </button>
      </aside>

      {/* Mobile floating scale pill + drawer */}
      <div className="fixed right-3 top-[66px] z-40 md:hidden">
        <button
          type="button"
          onClick={() => setPinnedOpen((o) => !o)}
          aria-expanded={open}
          className={`flex items-center gap-2 border px-2.5 py-1.5 font-mono text-[0.7rem] tracking-[0.06em] backdrop-blur-md transition-colors ${dark ? "border-ivory/25 bg-char/75 text-ivory" : "border-char/25 bg-ivory/85 text-char"}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-clay" />
          <span>{cur.scale}</span>
          <span className="opacity-70">{cur.label}</span>
        </button>
        {open && (
          <div className="mt-1.5 w-52 border border-char/25 bg-ivory/95 p-2 text-char shadow-xl backdrop-blur-md">
            <ul className="grid max-h-[55svh] gap-0.5 overflow-y-auto">
              {RULER_STOPS.map((s, i) => (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => jump(s)}
                    className={`flex w-full items-center justify-between px-2 py-1.5 text-left text-[0.8rem] ${i === active ? "bg-char text-ivory font-semibold" : "text-char"}`}
                  >
                    <span>{s.label}</span>
                    <span className="font-mono text-[0.68rem] opacity-75">{s.scale}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
}
