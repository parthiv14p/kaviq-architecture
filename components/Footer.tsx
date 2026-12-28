"use client";
import { useEffect, useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { BRAND } from "@/lib/brand";
import { studio } from "@/lib/content";
import { house, materials } from "@/lib/house";
import { calm, gsap, useGSAP } from "@/lib/motion";
import { KaviQMark } from "./BrandMark";
import { A, useSite } from "./Shell";

const SWATCH_TONES = ["#4d4f52", "#9e774c", "#aba69c", "#b89c78", "#c2bcb1"] as const;
const PDF_URL = process.env.NEXT_PUBLIC_BASE_PATH === "." ? "" : BRAND.featured.boardPdf;

export function Footer() {
  const root = useRef<HTMLElement>(null);
  const { to } = useSite();
  const [activeMat, setActiveMat] = useState(0);
  const [copied, setCopied] = useState(false);
  const [blueprintLit, setBlueprintLit] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);

  useGSAP(() => {
    if (calm() || !root.current) return;
    gsap.from(root.current.querySelectorAll("[data-ft]"), {
      y: 18,
      autoAlpha: 0,
      duration: 0.65,
      stagger: 0.06,
      ease: "power3.out",
      scrollTrigger: { trigger: root.current, start: "top 90%", once: true },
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

  const selectedMat = materials[activeMat] ?? materials[0];

  return (
    <footer ref={root} data-tone="char" className="relative overflow-hidden bg-char text-ivory">
      <div className="gutter border-t border-graphite/70 pt-9 pb-6">
        {/* Single Compact Asymmetric Awwwards Architectural Row */}
        <div
          data-ft
          onPointerEnter={() => setBlueprintLit(true)}
          onPointerLeave={() => setBlueprintLit(false)}
          className="grid items-start gap-8 border-b border-graphite/60 pb-8 lg:grid-cols-12"
        >
          {/* Left (Col 1-4): Brand Monogram, Tagline, Actions & Compact Material Swatches */}
          <div className="flex flex-col justify-between gap-4 lg:col-span-4">
            <div>
              <div className="inline-flex items-center gap-2.5">
                <KaviQMark className="h-6 w-6 shrink-0" />
                <span className="font-mono text-[0.7rem] uppercase tracking-[0.09em] text-sand">
                  {house.name} · {studio.city}
                </span>
              </div>
              <h2 className="mt-3 max-w-[20ch] text-[clamp(1.45rem,2.2vw,2.1rem)] font-light leading-[1.12] tracking-[-0.03em] text-ivory">
                Every line drawn is built to walk through.
              </h2>
            </div>

            {/* Interactive Micro Swatch Palette */}
            <div>
              <div className="flex max-w-[14rem] gap-1.5">
                {materials.map((m, i) => (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => setActiveMat(i)}
                    onPointerEnter={() => setActiveMat(i)}
                    aria-label={`Inspect ${m.name} specification`}
                    aria-pressed={activeMat === i}
                    className={`h-4 flex-1 border transition-all ${activeMat === i ? "border-ivory scale-y-125" : "border-graphite/70 opacity-75 hover:opacity-100"}`}
                    style={{ backgroundColor: SWATCH_TONES[i] }}
                  />
                ))}
              </div>
              <p className="mt-1.5 truncate font-mono text-[0.68rem] uppercase tracking-[0.07em] text-sand">
                {selectedMat.name} <span className="text-stone">· {selectedMat.use}</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <A href="/contact" className="btn btn-inv !min-h-[40px] !px-5 text-[0.85rem]">
                Start a Project
              </A>
              {PDF_URL && (
                <a
                  href={asset(PDF_URL)}
                  download
                  className="tap font-mono text-[0.7rem] uppercase tracking-[0.08em] text-sand hover:text-ivory"
                >
                  <span className="link">A1 Board (PDF)</span>
                </a>
              )}
            </div>
          </div>

          {/* Center (Col 5-7): Compact South Elevation Blueprint Card */}
          <div className="lg:col-span-4">
            <div className="border border-graphite/70 bg-black/20 p-3.5">
              <div className="mb-2 flex items-center justify-between font-mono text-[0.64rem] uppercase tracking-[0.08em] text-stone">
                <span>DWG {BRAND.featured.code.replace("00", "09")} · South Elevation</span>
                <span className={blueprintLit ? "text-clay transition-colors" : "transition-colors"}>{BRAND.featured.spanLabel}</span>
              </div>
              <svg viewBox="-27 -13 50 15" className="w-full overflow-visible" fill="none" aria-hidden>
                <line x1="-26" y1="1.4" x2="22" y2="1.4" stroke="#444444" strokeWidth="0.1" strokeDasharray="0.4 0.3" />
                <rect x="-25.4" y="-0.03" width="41.8" height="0.55" stroke="#7a766f" strokeWidth="0.11" />
                <rect x="-24.9" y="-3.6" width="20.37" height="0.28" stroke="#a6a29b" strokeWidth="0.11" />
                <rect x="-23.1" y="-3.32" width="18.55" height="3.29" stroke="#7a766f" strokeWidth="0.1" />
                <rect x="-6.1" y="-12.2" width="1.6" height="12.17" stroke="#d8d0c2" strokeWidth="0.13" />
                <polygon
                  points="-4.5,-0.03 -4.5,-4.95 0,-10.45 4.5,-4.95 4.5,-0.03"
                  stroke={blueprintLit ? "#9B3A24" : "#f4f1ea"}
                  strokeWidth="0.16"
                  className="transition-colors duration-500"
                />
                <rect x="4.5" y="-7.05" width="16.1" height="3.85" stroke="#d8d0c2" strokeWidth="0.13" />
                <rect x="13.35" y="-6.5" width="6.65" height="2.95" stroke="#7a766f" strokeWidth="0.09" />
                <circle cx="-4.8" cy="-0.9" r="0.35" fill="#9B3A24" />
              </svg>
              <div className="mt-2 flex items-center justify-between font-mono text-[0.64rem] uppercase tracking-[0.08em] text-sand">
                <span>Optical 4K Experience</span>
                <button type="button" onClick={() => to(0)} className="text-ivory transition-colors hover:text-clay">
                  Return to Top ↑
                </button>
              </div>
            </div>
          </div>

          {/* Right (Col 8-12): Tight Directory + Direct Studio Channel */}
          <div className="grid gap-6 sm:grid-cols-2 lg:col-span-4">
            <nav aria-label="Footer navigation" className="flex flex-col items-start">
              <p className="mb-1.5 font-mono text-[0.66rem] uppercase tracking-[0.09em] text-stone">Explore</p>
              {[
                ["Projects Archive", "/projects"],
                ["Four Moves", "/#studio"],
                ["Materials & Eaves", "/#materials-section"],
                ["A1 Board", "/board"],
                ["Services", "/#services"],
              ].map(([label, href]) => (
                <A key={label} href={href} className="tap -my-1.5 text-[0.92rem]">
                  <span className="link link-off">{label}</span>
                </A>
              ))}
            </nav>

            <div className="flex flex-col justify-between gap-4">
              <div>
                <p className="mb-1.5 font-mono text-[0.66rem] uppercase tracking-[0.09em] text-stone">Studio</p>
                <div className="flex items-center gap-2">
                  <a href={`mailto:${studio.email}`} className="text-[0.96rem] font-medium text-ivory hover:text-sand">
                    <span className="link">{studio.email}</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => void copyEmail()}
                    className="border border-graphite px-1.5 py-0.5 font-mono text-[0.6rem] uppercase tracking-[0.07em] text-sand transition-colors hover:border-ivory hover:text-ivory"
                  >
                    {copied ? "Copied ✓" : "Copy"}
                  </button>
                </div>
                <p className="mt-1.5 text-[0.84rem] text-sand">{studio.address}</p>
              </div>

              <div className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-[0.68rem] uppercase tracking-[0.08em]">
                {studio.website && (
                  <a href={studio.website} target="_blank" rel="noreferrer" className="text-ivory hover:text-clay">
                    <span className="link">{BRAND.websiteHost} ↗</span>
                  </a>
                )}
                {studio.instagram && (
                  <a href={studio.instagram} target="_blank" rel="noreferrer" className="text-ivory hover:text-clay">
                    <span className="link">{studio.igHandle} ↗</span>
                  </a>
                )}
                <a href={asset(BRAND.featured.logoSvg)} download className="text-sand hover:text-ivory">
                  <span className="link">Logo SVG</span>
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Bold Compact Studio Wordmark + Single Colophon Strip */}
        <div className="flex flex-wrap items-baseline justify-between gap-4 pt-3">
          <p
            aria-hidden
            className="select-none whitespace-nowrap text-[clamp(3.2rem,11.5vw,13rem)] font-medium leading-[0.88] tracking-[-0.07em] text-ivory"
          >
            {studio.name}
          </p>
          <span
            aria-hidden
            className="hidden font-mono text-[clamp(0.72rem,1.1vw,1rem)] uppercase tracking-[0.14em] text-clay sm:inline"
          >
            House · Studio
          </span>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-1 border-t border-graphite/60 pt-4 font-mono text-[0.68rem] uppercase tracking-[0.07em] text-stone">
          <span>© {new Date().getFullYear()} {BRAND.legalName}</span>
          <span className="flex gap-x-6">
            <A href="/admin" className="hover:text-ivory">
              <span className="link">Studio CMS</span>
            </A>
            <A href="/privacy#credits" className="hover:text-ivory">
              <span className="link">Image credits</span>
            </A>
            <A href="/privacy" className="hover:text-ivory">
              <span className="link">Privacy Policy</span>
            </A>
          </span>
        </div>
      </div>
    </footer>
  );
}
