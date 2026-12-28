"use client";
import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";
import { playSheetTick } from "@/lib/sound";
import { useSite } from "./Shell";

export type RulerStop = {
  id: string;
  code: string;
  label: string;
  scale: string;
  target: string;
  progress?: number;
};

export const RULER_STOPS: RulerStop[] = [
  { id: "hero", code: "00", label: "Drawing & Lens", scale: "1:200", target: '[data-chapter="hero"]', progress: 0 },
  { id: "site", code: "01", label: "Site Plan", scale: "1:500", target: '[data-chapter="plans"]', progress: 0.12 },
  { id: "first", code: "02", label: "First Floor", scale: "1:100", target: '[data-chapter="plans"]', progress: 0.50 },
  { id: "ground", code: "03", label: "Ground Floor", scale: "1:100", target: '[data-chapter="plans"]', progress: 0.86 },
  { id: "axo", code: "04", label: "Exploded View", scale: "1:100", target: '[data-chapter="axo"]', progress: 0.90 },
  { id: "elev", code: "05", label: "Elevations", scale: "1:100", target: '[data-chapter="elevations"]', progress: 0.19 },
  { id: "sec", code: "06", label: "Section Cut", scale: "1:50", target: '[data-chapter="section"]', progress: 0.68 },
  { id: "rooms", code: "07", label: "Walk Rooms", scale: "1:1", target: '[data-chapter="rooms"]', progress: 0.18 },
  { id: "moves", code: "08", label: "Four Moves", scale: "1:250", target: "#studio", progress: 0.4 },
  { id: "materials", code: "09", label: "Five Materials", scale: "1:10", target: "#materials-section", progress: 0 },
  { id: "eaves", code: "10", label: "Eaves Detail", scale: "1:5", target: "#eaves-section", progress: 0.5 },
  { id: "board", code: "11", label: "A1 Board", scale: "A1", target: "#board", progress: 0.92 },
  { id: "projects", code: "12", label: "Archive", scale: "INDEX", target: "#projects", progress: 0 },
  { id: "closing", code: "13", label: "Solar Dial", scale: "SUN", target: '[data-chapter="closing"]', progress: 0.5 },
];

/**
 * Architectural Vernier Scale Rail:
 * At rest, shows only a razor-thin vertical calibration hairline & terracotta cursor on the right margin
 * so it never covers artwork or content on hover. Clicking opens a horizontal Bottom Vernier Compass Ribbon.
 */
export function ScaleRuler() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [dark, setDark] = useState(false);
  const needle = useRef<HTMLDivElement>(null);
  const scaleTag = useRef<HTMLSpanElement>(null);
  const { to } = useSite();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    let lastActive = -1, lastDark = false;
    const tick = () => {
      const doc = document.documentElement;
      const maxY = Math.max(1, doc.scrollHeight - window.innerHeight);
      const y = window.scrollY;
      const pct = Math.min(1, Math.max(0, y / maxY));
      if (needle.current) needle.current.style.transform = `translate3d(0, ${(pct * 100).toFixed(2)}%, 0)`;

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
    setOpen(false);
  };

  const cur = RULER_STOPS[active] ?? RULER_STOPS[0];

  return (
    <>
      {/* Minimal Hairline Vernier Scale Trigger (click-only, zero intrusive hover box) */}
      <aside
        aria-label="Architectural scale navigation"
        className={`fixed right-2.5 top-1/2 z-40 hidden -translate-y-1/2 select-none md:flex ${dark ? "text-ivory" : "text-char"}`}
      >
        <button
          type="button"
          onClick={() => {
            playSheetTick(0.65);
            setOpen((o) => !o);
          }}
          aria-expanded={open}
          aria-label="Open architectural horizontal vernier sheet index"
          title="Open architectural sheet index"
          className="group relative flex h-[38svh] w-7 flex-col items-end justify-between py-1 opacity-70 transition-opacity hover:opacity-100"
        >
          <span ref={scaleTag} className="font-mono text-[0.6rem] tracking-[0.08em]">
            {cur.scale}
          </span>
          <div className="relative my-2 w-3.5 flex-1">
            <div className="absolute inset-y-0 right-0 flex flex-col justify-between">
              {Array.from({ length: 17 }, (_, i) => (
                <span
                  key={i}
                  className="block h-px bg-current"
                  style={{ width: i % 4 === 0 ? 11 : 5, opacity: i % 4 === 0 ? 0.65 : 0.25 }}
                />
              ))}
            </div>
            <div ref={needle} className="absolute inset-0">
              <span className="absolute right-0 top-0 h-[2px] w-4 -translate-y-1/2 bg-clay shadow-[0_0_8px_rgba(155,58,36,0.7)]" />
            </div>
          </div>
          <span className="font-mono text-[0.58rem] tracking-[0.08em] text-clay">
            {open ? "CLOSE" : "SHEET"}
          </span>
        </button>
      </aside>

      {/* Mobile Compact Sheet Pill */}
      <div className="fixed right-3 top-[66px] z-40 md:hidden">
        <button
          type="button"
          onClick={() => {
            playSheetTick(0.65);
            setOpen((o) => !o);
          }}
          aria-expanded={open}
          className={`flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[0.66rem] uppercase tracking-[0.06em] backdrop-blur-md transition-colors ${dark ? "border-ivory/25 bg-char/75 text-ivory" : "border-char/25 bg-ivory/85 text-char"}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-clay" />
          <span>{cur.code}</span>
          <span className="opacity-70">{cur.scale}</span>
        </button>
      </div>

      {/* Bottom Horizontal Draftsman's Vernier Rule Drawer (only visible on click) */}
      {open && (
        <div
          role="dialog"
          aria-label="Draftsman Vernier Sheet Selector"
          className="pointer-events-auto fixed inset-x-0 bottom-0 z-[85] border-t border-ivory/15 bg-char/95 px-[clamp(16px,3.9vw,72px)] py-4 text-ivory shadow-[0_-18px_50px_rgba(0,0,0,0.45)] backdrop-blur-xl"
        >
          <div className="mb-3 flex items-center justify-between font-mono text-[0.68rem] uppercase tracking-[0.09em] text-sand">
            <div className="flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-clay" />
              <span>Vernier Sheet Rail · Current: {cur.code} {cur.label} ({cur.scale})</span>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="border border-ivory/25 px-2.5 py-0.5 text-[0.65rem] text-ivory hover:bg-ivory hover:text-char"
            >
              Close [ESC]
            </button>
          </div>

          <div className="relative flex gap-2 overflow-x-auto pb-1.5">
            {RULER_STOPS.map((s, i) => {
              const isAct = i === active;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => jump(s)}
                  className={`group flex min-w-[7.5rem] shrink-0 flex-col justify-between border px-3 py-2.5 text-left transition-all ${
                    isAct
                      ? "border-clay bg-ivory text-char"
                      : "border-white/15 bg-white/5 text-sand hover:border-ivory/50 hover:text-ivory"
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-[0.62rem] uppercase tracking-[0.08em]">
                    <span className={isAct ? "text-clay font-semibold" : "text-stone"}>{s.code}</span>
                    <span>{s.scale}</span>
                  </div>
                  <p className="mt-2 truncate text-[0.82rem] font-medium tracking-[-0.01em]">{s.label}</p>
                  <span
                    className={`mt-2 block h-[2px] w-full ${
                      isAct ? "bg-clay" : "bg-white/10 group-hover:bg-ivory/40"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
}
