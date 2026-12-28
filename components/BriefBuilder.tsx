"use client";
import { useMemo } from "react";
import { trackEvent } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";
import { playSheetTick } from "@/lib/sound";

export type SiteType = "Lakeside" | "Forest" | "Urban" | "Slope";
export type MassForm = "Linear Courtyard" | "Gable Pavilion" | "Stacked Cantilever";
export type PaletteName = "Zinc" | "Cedar" | "Concrete" | "Oak" | "Limestone";

export type SpatialBrief = {
  site: SiteType;
  form: MassForm;
  material: PaletteName;
  areaSqm: number;
};

const SITES: SiteType[] = ["Lakeside", "Forest", "Urban", "Slope"];
const FORMS: MassForm[] = ["Linear Courtyard", "Gable Pavilion", "Stacked Cantilever"];
const TONES: Record<PaletteName, { top: string; south: string; west: string; label: string }> = {
  Zinc: { top: "#55524d", south: "#3e3c38", west: "#282724", label: "Standing-seam zinc" },
  Cedar: { top: "#D9B68C", south: "#C0966A", west: "#9e764d", label: "Oiled red cedar" },
  Concrete: { top: "#cfc9be", south: "#b7b0a3", west: "#9c9588", label: "Board-marked concrete" },
  Oak: { top: "#cfb084", south: "#b49163", west: "#8f6f46", label: "Quarter-sawn oak" },
  Limestone: { top: "#f1ede4", south: "#ded7c9", west: "#c5bdb0", label: "Honed pale limestone" },
};
const PALETTES = Object.keys(TONES) as PaletteName[];

type P3 = [number, number, number];
const A = (30 * Math.PI) / 180;
const E = (28 * Math.PI) / 180;
const flat = ([x, y, z]: P3): [number, number] => [
  x * Math.cos(A) + z * Math.sin(A),
  -y * Math.cos(E) - (x * Math.sin(A) - z * Math.cos(A)) * Math.sin(E),
];
const poly = (...p: P3[]) => "M" + p.map((q) => flat(q).map((n) => n.toFixed(2)).join(" ")).join("L") + "Z";

function IsoBlock({
  b,
  tone,
}: {
  b: [number, number, number, number, number, number];
  tone: { top: string; south: string; west: string };
}) {
  const [x0, x1, y0, y1, z0, z1] = b;
  return (
    <g stroke="#222222" strokeWidth="0.14" strokeLinejoin="round">
      <path d={poly([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0])} fill={tone.west} />
      <path d={poly([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1])} fill={tone.south} />
      <path d={poly([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1])} fill={tone.top} />
    </g>
  );
}

export function BriefBuilder({
  brief,
  onChange,
}: {
  brief: SpatialBrief;
  onChange: (next: SpatialBrief) => void;
}) {
  const scale = useMemo(() => 0.72 + ((brief.areaSqm - 140) / 660) * 0.52, [brief.areaSqm]);
  const mainTone = TONES[brief.material];
  const secondaryTone = TONES.Limestone;
  const darkTone = TONES.Zinc;

  const estRooms = Math.max(3, Math.round(brief.areaSqm / 55));

  const downloadBrief = () => {
    playSheetTick(0.8);
    trackEvent("brief_download_card", { site: brief.site, form: brief.form, material: brief.material, area: brief.areaSqm });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="840" height="594" viewBox="0 0 840 594">
  <rect width="840" height="594" fill="#F4F1EA"/>
  <rect x="28" y="28" width="784" height="538" fill="none" stroke="#222222" stroke-width="1"/>
  <text x="54" y="80" font-family="sans-serif" font-size="36" fill="#222222" font-weight="600">${BRAND.shortName} — Spatial Brief</text>
  <line x1="54" y1="104" x2="786" y2="104" stroke="#222222" stroke-width="1"/>
  <text x="54" y="152" font-family="monospace" font-size="14" fill="#444444">SITE CONTEXT</text>
  <text x="54" y="182" font-family="sans-serif" font-size="24" fill="#222222">${brief.site}</text>
  <text x="54" y="236" font-family="monospace" font-size="14" fill="#444444">MASSING TYPOLOGY</text>
  <text x="54" y="266" font-family="sans-serif" font-size="24" fill="#222222">${brief.form}</text>
  <text x="54" y="320" font-family="monospace" font-size="14" fill="#444444">PRIMARY MATERIAL</text>
  <text x="54" y="350" font-family="sans-serif" font-size="24" fill="#222222">${brief.material} (${mainTone.label})</text>
  <text x="54" y="404" font-family="monospace" font-size="14" fill="#444444">TARGET FOOTPRINT</text>
  <text x="54" y="434" font-family="sans-serif" font-size="24" fill="#222222">${brief.areaSqm} m² · Approx. ${estRooms} primary rooms</text>
  <text x="54" y="532" font-family="monospace" font-size="13" fill="#444444">${BRAND.websiteHost} · ${BRAND.email} · ${BRAND.igHandle}</text>
</svg>`;
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${BRAND.featured.briefPrefix}-${brief.site.toLowerCase()}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="border border-char/20 bg-white p-6 md:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-char/15 pb-4">
        <div>
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-clay">Parametric Study</p>
          <h2 className="mt-1 text-title">Shape your spatial brief</h2>
        </div>
        <button type="button" onClick={downloadBrief} className="tap font-mono text-[0.75rem] uppercase tracking-[0.06em] underline underline-offset-4">
          Download Brief (.svg)
        </button>
      </div>

      <div className="mt-6 grid items-center gap-8 lg:grid-cols-12">
        {/* Live Isometric Massing SVG */}
        <div className="bg-ivory p-4 lg:col-span-6">
          <svg viewBox="-28 -22 56 38" className="w-full" role="img" aria-label={`Isometric massing preview for ${brief.form} on ${brief.site}`}>
            {/* Site ground */}
            <path d={poly([-20, -0.3, -15], [20, -0.3, -15], [20, -0.3, 14], [-20, -0.3, 14])} fill="#EBE6DB" stroke="#222" strokeWidth="0.12" />
            {brief.site === "Lakeside" && (
              <path d={poly([-20, -1.1, 7], [20, -1.1, 7], [20, -1.1, 15], [-20, -1.1, 15])} fill="#cfd8d6" stroke="#222" strokeWidth="0.12" />
            )}
            {brief.site === "Slope" && (
              <path d={poly([-20, 2.4, -15], [20, 2.4, -15], [20, -0.3, 0], [-20, -0.3, 0])} fill="#dfd9cc" stroke="#222" strokeWidth="0.12" />
            )}
            {brief.site === "Urban" && (
              <>
                <IsoBlock b={[-19, -14, 0, 5.5, -13, 4]} tone={{ top: "#e2ddd2", south: "#d5cfc4", west: "#c7c1b6" }} />
                <IsoBlock b={[14, 19, 0, 6.2, -13, 4]} tone={{ top: "#e2ddd2", south: "#d5cfc4", west: "#c7c1b6" }} />
              </>
            )}
            {(brief.site === "Forest" || brief.site === "Lakeside") && (
              <g fill="#DDE0D0" stroke="#6d7355" strokeWidth="0.12">
                {[[-15, -11, 7], [-9, -13, 8.5], [13, -11, 7.5], [16, -6, 6.5]].map(([x, z, h], i) => {
                  const [X, Y] = flat([x, 0, z]);
                  return <path key={i} d={`M${X - 1.2} ${Y}L${X} ${Y - h * 0.72}L${X + 1.2} ${Y}Z`} />;
                })}
              </g>
            )}

            {/* Parametric Massing Forms */}
            {brief.form === "Linear Courtyard" && (
              <>
                <IsoBlock b={[-11 * scale, 11 * scale, 0, 3.2, -7 * scale, -3.5 * scale]} tone={secondaryTone} />
                <IsoBlock b={[-11 * scale, -7 * scale, 0, 3.2, -3.5 * scale, 3 * scale]} tone={secondaryTone} />
                <IsoBlock b={[-11 * scale, 11 * scale, 0, 3.2, 3 * scale, 6.2 * scale]} tone={mainTone} />
              </>
            )}
            {brief.form === "Gable Pavilion" && (
              <>
                <IsoBlock b={[-10 * scale, -2.5 * scale, 0, 3.0, -5 * scale, 3 * scale]} tone={secondaryTone} />
                <IsoBlock b={[2.5 * scale, 10 * scale, 0, 3.0, -5 * scale, 3 * scale]} tone={secondaryTone} />
                <IsoBlock b={[-2.8 * scale, 2.8 * scale, 0, 4.4, -7 * scale, 5.5 * scale]} tone={mainTone} />
                <g stroke="#222" strokeWidth="0.14" strokeLinejoin="round">
                  <path d={poly([-2.8 * scale, 4.4, -7 * scale], [-2.8 * scale, 4.4, 5.5 * scale], [0, 8.4, 5.5 * scale], [0, 8.4, -7 * scale])} fill={darkTone.top} />
                  <path d={poly([-2.8 * scale, 4.4, 5.5 * scale], [2.8 * scale, 4.4, 5.5 * scale], [0, 8.4, 5.5 * scale])} fill="#F0C98F" />
                </g>
              </>
            )}
            {brief.form === "Stacked Cantilever" && (
              <>
                <IsoBlock b={[-9 * scale, 4 * scale, 0, 3.2, -6 * scale, 3.5 * scale]} tone={secondaryTone} />
                <IsoBlock b={[-2 * scale, 11 * scale, 3.2, 6.4, -4 * scale, 5 * scale]} tone={mainTone} />
              </>
            )}
          </svg>
          <div className="mt-2 flex justify-between font-mono text-[0.7rem] text-graphite">
            <span>{brief.areaSqm} M² · ~{estRooms} ROOMS</span>
            <span>{brief.material.toUpperCase()} · {brief.site.toUpperCase()}</span>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="grid gap-5 lg:col-span-6">
          <div>
            <p className="mb-2 font-mono text-[0.72rem] uppercase tracking-[0.06em] text-graphite">1. Site Context</p>
            <div className="flex flex-wrap gap-2">
              {SITES.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => { playSheetTick(0.6); onChange({ ...brief, site: s }); }}
                  className={`border px-3 py-1.5 text-note transition-colors ${brief.site === s ? "border-char bg-char text-ivory" : "border-char/25 hover:border-char"}`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 font-mono text-[0.72rem] uppercase tracking-[0.06em] text-graphite">2. Spatial Form</p>
            <div className="flex flex-wrap gap-2">
              {FORMS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => { playSheetTick(0.6); onChange({ ...brief, form: f }); }}
                  className={`border px-3 py-1.5 text-note transition-colors ${brief.form === f ? "border-char bg-char text-ivory" : "border-char/25 hover:border-char"}`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 font-mono text-[0.72rem] uppercase tracking-[0.06em] text-graphite">3. Primary Palette</p>
            <div className="flex flex-wrap gap-2">
              {PALETTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => { playSheetTick(0.6); onChange({ ...brief, material: m }); }}
                  className={`inline-flex items-center gap-2 border px-3 py-1.5 text-note transition-colors ${brief.material === m ? "border-char bg-char text-ivory" : "border-char/25 hover:border-char"}`}
                >
                  <span className="h-3 w-3 rounded-full border border-char/25" style={{ backgroundColor: TONES[m].top }} />
                  <span>{m}</span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-1 flex justify-between font-mono text-[0.72rem] uppercase tracking-[0.06em] text-graphite">
              <label htmlFor="brief-area">4. Approximate Footprint</label>
              <span className="font-semibold text-char">{brief.areaSqm} m²</span>
            </div>
            <input
              id="brief-area"
              type="range"
              min={140}
              max={800}
              step={20}
              value={brief.areaSqm}
              onChange={(e) => onChange({ ...brief, areaSqm: Number(e.target.value) })}
              className="w-full cursor-ew-resize accent-char"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
