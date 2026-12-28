"use client";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { studio } from "@/lib/content";
import { house, materials } from "@/lib/house";
import { calm, gsap, useGSAP } from "@/lib/motion";
import { KaviQMark } from "./BrandMark";
import { A, useSite } from "./Shell";

const SWATCH_TONES = ["#4d4f52", "#9e774c", "#aba69c", "#b89c78", "#c2bcb1"] as const;

const PDF_URL = process.env.NEXT_PUBLIC_BASE_PATH === "." ? "" : "/board/kaviq-house-board.pdf";

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const { to } = useSite();
  const [activeMat, setActiveMat] = useState(0);
  const [copied, setCopied] = useState(false);
  const [blueprintLit, setBlueprintLit] = useState(false);
  const [glow, setGlow] = useState({ x: 50, y: 50 });

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2200);
    return () => clearTimeout(id);
  }, [copied]);

  useGSAP(() => {
    if (calm() || !root.current) return;
    gsap.from(root.current.querySelectorAll("[data-ft]"), {
      y: 26,
      autoAlpha: 0,
      duration: 0.75,
      stagger: 0.08,
      ease: "power3.out",
      scrollTrigger: { trigger: root.current, start: "top 86%", once: true },
    });
  }, { scope: root });

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(studio.email);
      setCopied(true);
    } catch {
      window.location.href = `mailto:${studio.email}`;
    }
  };

  const social = [
    ["Instagram", studio.instagram],
    ["LinkedIn", studio.linkedin],
  ].filter(([, u]) => u);

  const selectedMat = materials[activeMat] ?? materials[0];

  return (
    <footer
      ref={root}
      data-tone="char"
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setGlow({
          x: ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100,
          y: ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100,
        });
      }}
      className="relative overflow-hidden bg-char text-ivory"
    >
      {/* Subtle architectural pointer warmth */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-45 transition-opacity duration-500"
        style={{
          background: `radial-gradient(circle 42rem at ${glow.x}% ${glow.y}%, rgba(155, 58, 36, 0.14), transparent 68%)`,
        }}
      />

      {/* Hairline Drafting Grid Margin Header */}
      <div className="gutter relative border-t border-graphite/70 pt-6">
        <div
          data-ft
          className="flex flex-wrap items-center justify-between gap-4 border-b border-graphite/60 py-5 font-mono text-[0.7rem] uppercase tracking-[0.09em] text-sand"
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="h-2 w-2 rounded-full bg-clay" aria-hidden />
            <span>DWG KQ-09 · {house.name} Studio Colophon</span>
            <span className="hidden text-stone sm:inline">·</span>
            <span className="hidden text-stone sm:inline">EL +9.9 M RIDGE · SCALE 1:100</span>
          </div>
          <button
            type="button"
            onClick={() => to(0)}
            className="tap -my-2 inline-flex items-center gap-2 border border-graphite/80 px-3 py-1.5 font-mono text-[0.68rem] uppercase tracking-[0.09em] text-ivory transition-colors hover:border-ivory hover:bg-ivory hover:text-char"
          >
            <span>Return to Top</span>
            <span aria-hidden>↑</span>
          </button>
        </div>

        {/* Hero Statement + Architectural Elevation Wireframe + Primary CTAs */}
        <div
          data-ft
          className="grid items-end gap-10 border-b border-graphite/60 py-[clamp(40px,7svh,84px)] lg:grid-cols-12"
          onPointerEnter={() => setBlueprintLit(true)}
          onPointerLeave={() => setBlueprintLit(false)}
        >
          <div className="lg:col-span-7">
            <div className="mb-5 inline-flex items-center gap-3">
              <KaviQMark className="h-8 w-8 shrink-0" />
              <span className="font-mono text-[0.74rem] uppercase tracking-[0.09em] text-sand">
                {studio.name} · {studio.city}
              </span>
            </div>
            <h2 className="max-w-[14ch] text-[clamp(2.2rem,4.4vw,4.7rem)] font-light leading-[1.03] tracking-[-0.045em] text-ivory">
              Every line drawn is a place built to walk through.
            </h2>
            <p className="mt-4 max-w-[46ch] text-lead text-sand">{studio.about}</p>
            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <A href="/walk" className="btn btn-inv">
                Walk KaviQ House in 3D
              </A>
              <A href="/contact" className="btn btn-line-inv">
                Start a Project
              </A>
              {PDF_URL && (
                <a
                  href={asset(PDF_URL)}
                  download
                  className="tap px-3 font-mono text-[0.74rem] uppercase tracking-[0.08em] text-sand transition-colors hover:text-ivory"
                >
                  <span className="link">Download A1 Board (PDF)</span>
                </a>
              )}
            </div>
          </div>

          {/* Interactive Vector South Elevation Blueprint of KaviQ House */}
          <div className="lg:col-span-5">
            <div className="relative border border-graphite/70 bg-black/20 p-5">
              <div className="mb-3 flex items-center justify-between font-mono text-[0.66rem] uppercase tracking-[0.09em] text-stone">
                <span>South Lake Elevation · KaviQ House</span>
                <span className={blueprintLit ? "text-clay transition-colors" : "transition-colors"}>46.0 M SPAN</span>
              </div>
              <svg
                viewBox="-27 -13 50 15"
                className="w-full overflow-visible"
                fill="none"
                aria-hidden
              >
                {/* Waterline Datum */}
                <line x1="-26" y1="1.4" x2="22" y2="1.4" stroke="#444444" strokeWidth="0.1" strokeDasharray="0.4 0.3" />
                {/* Limestone Terrace & Jetty */}
                <rect x="-25.4" y="-0.03" width="41.8" height="0.55" stroke="#7a766f" strokeWidth="0.11" />
                <line x1="-6" y1="0.8" x2="6" y2="0.8" stroke="#666" strokeWidth="0.1" />
                {/* West Living Wing */}
                <rect x="-24.9" y="-3.6" width="20.37" height="0.28" stroke="#a6a29b" strokeWidth="0.11" />
                <rect x="-23.1" y="-3.32" width="18.55" height="3.29" stroke="#7a766f" strokeWidth="0.1" />
                {[-20, -17, -14, -11, -8].map((x) => (
                  <line key={x} x1={x} y1="-3.32" x2={x} y2="-0.03" stroke="#555" strokeWidth="0.07" />
                ))}
                {/* Concrete Chimney Tower */}
                <rect x="-6.1" y="-12.2" width="1.6" height="12.17" stroke="#d8d0c2" strokeWidth="0.13" />
                {/* Central Gable Hall */}
                <polygon
                  points="-4.5,-0.03 -4.5,-4.95 0,-10.45 4.5,-4.95 4.5,-0.03"
                  stroke={blueprintLit ? "#9B3A24" : "#f4f1ea"}
                  strokeWidth="0.16"
                  className="transition-colors duration-500"
                />
                {[-2.8, -1.4, 0, 1.4, 2.8].map((mx) => {
                  const topY = -4.95 - (1 - Math.abs(mx) / 4.5) * 5.45;
                  return <line key={mx} x1={mx} y1="-0.03" x2={mx} y2={topY} stroke="#666" strokeWidth="0.07" />;
                })}
                <line x1="-4.5" y1="-3.2" x2="4.5" y2="-3.2" stroke="#666" strokeWidth="0.08" />
                {/* Cantilevered Cedar Bedroom Box & Shear Pier */}
                <rect x="4.5" y="-7.05" width="16.1" height="3.85" stroke="#d8d0c2" strokeWidth="0.13" />
                <rect x="13.35" y="-6.5" width="6.65" height="2.95" stroke="#7a766f" strokeWidth="0.09" />
                <rect x="18.3" y="-3.2" width="0.4" height="3.17" stroke="#7a766f" strokeWidth="0.1" />
                {/* Hearth Glow Accent Node */}
                <circle cx="-4.8" cy="-0.9" r="0.35" fill="#9B3A24" />
              </svg>
              <div className="mt-3 flex items-center justify-between font-mono text-[0.65rem] uppercase tracking-[0.08em] text-sand">
                <span>Great Hall · Courtyard · Cantilever Wing</span>
                <A href="/walk?cam=hall" className="text-ivory hover:text-clay transition-colors">
                  Enter Model →
                </A>
              </div>
            </div>
          </div>
        </div>

        {/* Multi-Column Architectural Directory & Material Palette */}
        <div data-ft className="grid gap-10 border-b border-graphite/60 py-12 md:grid-cols-12">
          {/* Practice & Interactive Tectonic Material Swatches */}
          <div className="md:col-span-4">
            <p className="font-mono text-[0.68rem] uppercase tracking-[0.09em] text-stone">Tectonic Material Index</p>
            <div className="mt-3 flex gap-2">
              {materials.map((m, i) => (
                <button
                  key={m.name}
                  type="button"
                  onClick={() => setActiveMat(i)}
                  onPointerEnter={() => setActiveMat(i)}
                  aria-label={`Inspect ${m.name} specification`}
                  aria-pressed={activeMat === i}
                  className={`group flex-1 border p-1 transition-all ${
                    activeMat === i ? "border-ivory bg-white/10" : "border-graphite/70 hover:border-sand"
                  }`}
                >
                  <span className="block h-7 w-full" style={{ backgroundColor: SWATCH_TONES[i] }} />
                </button>
              ))}
            </div>
            <div className="mt-3 min-h-[4.2rem] border-l border-clay pl-3">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ivory">
                {selectedMat.name} — {selectedMat.use}
              </p>
              <p className="mt-1 text-[0.86rem] leading-snug text-sand">{selectedMat.spec}</p>
            </div>
            <A href="/#materials-section" className="tap mt-1 font-mono text-[0.7rem] uppercase tracking-[0.08em] text-stone hover:text-ivory">
              <span className="link">Explore material study →</span>
            </A>
          </div>

          {/* Column 2: KaviQ House Experience */}
          <nav aria-label="Architecture Sheets" className="flex flex-col items-start md:col-span-2">
            <p className="mb-2 font-mono text-[0.68rem] uppercase tracking-[0.09em] text-stone">KaviQ House</p>
            {[
              ["Film Story", "/"],
              ["3D FPP Walk", "/walk"],
              ["Four Moves", "/#studio"],
              ["Eaves Detail", "/#eaves-section"],
              ["A1 Board", "/board"],
            ].map(([label, href]) => (
              <A key={label} href={href} className="tap -my-0.5 text-[0.95rem]">
                <span className="link link-off">{label}</span>
              </A>
            ))}
          </nav>

          {/* Column 3: Practice & Portfolio */}
          <nav aria-label="Studio Archive" className="flex flex-col items-start md:col-span-2">
            <p className="mb-2 font-mono text-[0.68rem] uppercase tracking-[0.09em] text-stone">Practice</p>
            {[
              ["Projects", "/projects"],
              ["Featured Works", "/#projects"],
              ["How We Work", "/#process"],
              ["Services", "/#services"],
              ["Brief Builder", "/contact"],
            ].map(([label, href]) => (
              <A key={label} href={href} className="tap -my-0.5 text-[0.95rem]">
                <span className="link link-off">{label}</span>
              </A>
            ))}
          </nav>

          {/* Column 4: Direct Enquiries, Social & Brand Assets */}
          <div className="md:col-span-4">
            <p className="mb-2 font-mono text-[0.68rem] uppercase tracking-[0.09em] text-stone">Studio & Inquiries</p>
            <div className="flex flex-wrap items-center gap-3">
              <a href={`mailto:${studio.email}`} className="text-[1.08rem] font-medium text-ivory hover:text-sand">
                <span className="link">{studio.email}</span>
              </a>
              <button
                type="button"
                onClick={() => void copyEmail()}
                className="border border-graphite px-2 py-0.5 font-mono text-[0.66rem] uppercase tracking-[0.08em] text-sand transition-colors hover:border-ivory hover:text-ivory"
              >
                {copied ? "Copied ✓" : "Copy"}
              </button>
            </div>
            <address className="mt-3 not-italic text-[0.92rem] leading-relaxed text-sand">
              {studio.address} · {studio.phone}
            </address>

            <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2">
              {social.map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noreferrer"
                  className="tap font-mono text-[0.74rem] uppercase tracking-[0.08em] text-ivory hover:text-clay"
                >
                  <span className="link">{label} ↗</span>
                </a>
              ))}
              <a
                href={asset("/brand/kaviq-house-logo-horizontal.svg")}
                download
                className="tap font-mono text-[0.74rem] uppercase tracking-[0.08em] text-sand hover:text-ivory"
              >
                <span className="link">Logo Kit (SVG)</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Oversized Monumental Studio Signature */}
      <div className="gutter relative overflow-clip pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <p
            aria-hidden
            className="select-none whitespace-nowrap text-[clamp(3.6rem,13.8vw,16.5rem)] font-medium leading-[0.92] tracking-[-0.072em] text-ivory"
          >
            {studio.name}
          </p>
          <span
            aria-hidden
            className="hidden shrink-0 font-mono text-[clamp(0.75rem,1.4vw,1.25rem)] uppercase tracking-[0.14em] text-clay sm:inline"
          >
            House · Studio
          </span>
        </div>

        {/* Colophon Legal Bar */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-graphite/60 py-5 font-mono text-[0.72rem] uppercase tracking-[0.07em] text-stone">
          <span>© {new Date().getFullYear()} {studio.name} Architecture Studio</span>
          <span className="hidden md:inline text-sand/70">WebGL2 Optical Film · Three.js PBR Walkthrough</span>
          <span className="flex flex-wrap gap-x-7">
            <A href="/privacy#credits" className="tap">
              <span className="link">Image credits</span>
            </A>
            <A href="/privacy" className="tap">
              <span className="link">Privacy Policy</span>
            </A>
          </span>
        </div>
      </div>
    </footer>
  );
}
