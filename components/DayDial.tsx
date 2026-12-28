"use client";
import { useEffect, useRef, useState } from "react";
import { daylight, HOURS } from "@/lib/daylight";
import { calm, gsap } from "@/lib/motion";

const place = (i: number, n: number) => ({ left: `${(i / (n - 1)) * 100}%`, transform: `translateX(${i === 0 ? 0 : i === n - 1 ? -100 : -50}%)` });

/** The hours of a day on one line. In the opening it only shows the time; in the closing view the visitor can move the sun. */
export function DayDial({ hours = HOURS.length, read, className = "" }: { hours?: number; /** a passive dial asks for its hour */ read?: () => number; className?: string }) {
  const root = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), [near, setNear] = useState(-1), live = !read;
  useEffect(() => {
    let last = -1;
    const tick = () => { const h = read ? read() : daylight.hour; if (Math.abs(h - last) < 0.001 || !root.current) return; last = h; root.current.style.setProperty("--h", `${(h / (hours - 1)) * 100}%`); if (input.current) input.current.value = String(h); setNear(Math.round(h)); };
    gsap.ticker.add(tick); return () => gsap.ticker.remove(tick);
  }, [hours, read]);
  const glide = (h: number, d = 1.5) => { daylight.held = true; gsap.to(daylight, { hour: h, duration: calm() ? 0 : d, ease: "power2.inOut", overwrite: true }); };
  const settle = () => glide(Math.round(daylight.hour), 0.6); // come to rest on a full hour, where the picture is sharpest
  return (
    <div ref={root} className={className} aria-hidden={!live || undefined}>
      <div className="relative h-11">
        <span aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-current opacity-55" />
        <span aria-hidden className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-current shadow-[0_0_24px_4px_rgb(255_226_178/.75)]" style={{ left: "var(--h, 0%)" }} />
        {live && <input ref={input} type="range" min={0} max={hours - 1} step={0.01} defaultValue={2} aria-label="Time of day" aria-valuetext={HOURS[Math.max(0, near)]} className="absolute inset-0 h-full w-full cursor-ew-resize touch-pan-y opacity-0 [&:focus-visible+span]:outline-2"
          onChange={(e) => { daylight.held = true; gsap.killTweensOf(daylight); daylight.hour = Number(e.target.value); }} onPointerUp={settle}
          onKeyDown={(e) => { const d = e.key === "ArrowRight" || e.key === "ArrowUp" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowDown" ? -1 : 0; if (d) { e.preventDefault(); glide(gsap.utils.clamp(0, hours - 1, Math.round(daylight.hour) + d)); } }} />}
        {live && <span aria-hidden className="pointer-events-none absolute -inset-x-3 inset-y-0 outline-ivory" />}
      </div>
      <div className="relative h-11 font-semibold">{HOURS.slice(0, hours).map((n, i) => live
        ? <button key={n} type="button" aria-pressed={near === i} onClick={() => glide(i)} className="absolute top-0 min-h-11 opacity-70 transition-opacity hover:opacity-100 aria-pressed:opacity-100" style={place(i, hours)}>{n}</button>
        : <span key={n} data-on={near === i} className="absolute top-0 opacity-50 transition-opacity duration-500 data-[on=true]:opacity-100" style={place(i, hours)}>{n}</span>)}</div>
    </div>
  );
}
