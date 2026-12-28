"use client";
import { useEffect, useState } from "react";
import { house } from "@/lib/house";
import { calm } from "@/lib/motion";
import { KaviQMark } from "./BrandMark";

const ELEVATION_PATHS = [
  { d: "M-26 1.4 L22 1.4", len: 48, width: 0.14, delay: 0 },
  { d: "M-25.4 -0.03 H16.4 V0.52 H-25.4 Z", len: 85, width: 0.14, delay: 0.05 },
  { d: "M-23.1 -0.03 V-3.32 H-4.55 V-0.03", len: 26, width: 0.12, delay: 0.12 },
  { d: "M-24.9 -3.32 H-4.53 V-3.6 H-24.9 Z", len: 42, width: 0.14, delay: 0.18 },
  { d: "M-6.1 -0.03 V-12.2 H-4.5 V-0.03", len: 26, width: 0.16, delay: 0.25 },
  { d: "M-4.5 -0.03 V-4.95 L0 -10.45 L4.5 -4.95 V-0.03", len: 25, width: 0.22, delay: 0.34 },
  { d: "M-4.5 -3.2 H4.5", len: 9, width: 0.11, delay: 0.44 },
  { d: "M4.5 -7.05 H20.6 V-3.2 H4.5 Z", len: 40, width: 0.16, delay: 0.52 },
  { d: "M13.35 -6.5 H20.0 V-3.55 H13.35 Z", len: 19, width: 0.11, delay: 0.62 },
  { d: "M18.3 -3.2 V-0.03", len: 3.2, width: 0.14, delay: 0.7 },
] as const;

/**
 * Architectural Blueprint & Telemetry Preloader:
 * Traces KaviQ House's South Elevation SVG continuously along load progress with a terracotta
 * solar oculus before parting two drafting vellum blades via split-curtain reveal.
 */
export function Preloader({
  progress,
  ready,
  onDone,
}: {
  progress: number;
  ready: boolean;
  onDone: () => void;
}) {
  const [pct, setPct] = useState(0);
  const [exiting, setExiting] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (calm()) {
      setPct(100);
      setHidden(true);
      onDone();
      return;
    }
    let raf = 0;
    let cur = 0;
    const minWait = performance.now() + 950;
    const tick = () => {
      const target = ready ? 100 : Math.min(92, Math.max(24, Math.round(progress * 92)));
      cur += Math.max(0.75, (target - cur) * 0.09);
      if (ready && cur > 99.0 && performance.now() >= minWait) {
        setPct(100);
        setExiting(true);
        onDone();
        window.setTimeout(() => setHidden(true), 760);
        return;
      }
      setPct(Math.min(ready && performance.now() < minWait ? 98 : 100, Math.round(cur)));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [progress, ready, onDone]);

  if (hidden) return null;

  const pNorm = pct / 100;

  return (
    <div
      role="status"
      aria-label={`Loading ${house.name}: ${pct}%`}
      className="pointer-events-auto fixed inset-0 z-[110] overflow-hidden text-ivory"
    >
      {/* Left & right vellum drafting blades splitting apart cleanly on completion */}
      <div
        aria-hidden
        className="absolute inset-y-0 left-0 w-1/2 border-r border-white/15 bg-[#171716] transition-transform duration-700 ease-cut"
        style={{ transform: exiting ? "translateX(-101%)" : "translateX(0%)" }}
      />
      <div
        aria-hidden
        className="absolute inset-y-0 right-0 w-1/2 border-l border-white/15 bg-[#171716] transition-transform duration-700 ease-cut"
        style={{ transform: exiting ? "translateX(101%)" : "translateX(0%)" }}
      />

      <div
        className={`relative z-10 flex h-full flex-col justify-between p-[clamp(20px,4vw,56px)] transition-opacity duration-300 ${
          exiting ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="flex items-center justify-between font-mono text-[0.7rem] uppercase tracking-[0.1em] text-sand">
          <span className="inline-flex items-center gap-2.5">
            <KaviQMark className="h-5 w-5" />
            <span>KaviQ Architecture</span>
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-clay" />
            <span>Sheet KQ-00 · Optical 4K Story</span>
          </span>
        </div>

        <div className="mx-auto flex w-full max-w-[44rem] flex-col items-center">
          <svg viewBox="-27 -13.5 50 16" className="w-full overflow-visible" fill="none" aria-hidden>
            {ELEVATION_PATHS.map((p, i) => {
              const localP = Math.max(0, Math.min(1, (pNorm - p.delay) / Math.max(0.18, 1 - p.delay)));
              return (
                <path
                  key={i}
                  d={p.d}
                  stroke={i === 5 ? "#F4F1EA" : "#8E8A82"}
                  strokeWidth={p.width}
                  strokeDasharray={p.len}
                  strokeDashoffset={p.len * (1 - localP)}
                  strokeLinecap="square"
                />
              );
            })}
            <circle
              cx="-5.3"
              cy="-0.9"
              r={0.28 + pNorm * 0.16}
              fill="#9B3A24"
              style={{ opacity: Math.max(0.2, pNorm) }}
            />
          </svg>

          <div className="mt-6 flex w-full items-baseline justify-between border-t border-white/15 pt-4 font-mono">
            <div>
              <p className="text-[0.72rem] uppercase tracking-[0.1em] text-ivory">{house.name}</p>
              <p className="mt-0.5 text-[0.66rem] uppercase tracking-[0.08em] text-stone">
                {ready ? "HDR Shaders Compiled · Entering Elevation" : "Tracing Blueprint · Zinc · Cedar · Oak · Limestone"}
              </p>
            </div>
            <p className="text-[clamp(2rem,4vw,3.4rem)] font-light leading-none tracking-[-0.04em] tabular-nums text-ivory">
              {String(pct).padStart(3, "0")}
              <span className="ml-0.5 text-[0.42em] text-clay">%</span>
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between font-mono text-[0.66rem] uppercase tracking-[0.09em] text-stone">
          <span>EL +9.9 M Ridge · 517 m² Ground</span>
          <span>North 0° · Lakeside Rock</span>
        </div>
      </div>
    </div>
  );
}
