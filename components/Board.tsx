"use client";
import { useState } from "react";
import { trackEvent } from "@/lib/analytics";
import { asset } from "@/lib/asset";
import { BRAND } from "@/lib/brand";
import { area, climate, house, interiors, layers, materials, moves, rooms, type Room } from "@/lib/house";
import { playSheetTick } from "@/lib/sound";
import { Detail, Icon, Massing, North, Plan, SitePlan } from "./Drawings";

/**
 * The whole project on one upright A1 sheet. Every size is in cqw (a share of the board's own width),
 * so the same board works as a thumbnail, a full-screen view and a printed PDF.
 * When `interactive` is true, supports cross-highlighting across drawings, Brass Loupe inspection, and Redline Mode.
 */
const film = (n: string) => asset(`/film/wide/${n}.webp`);
const H = ({ children, note }: { children: string; note?: string }) => <h3 className="mb-[.7cqw] border-t border-char pt-[.55cqw] text-[1.35cqw] font-semibold leading-tight">{children}{note && <span className="ml-[.8cqw] font-normal text-graphite">{note}</span>}</h3>;
const T = "text-[1.12cqw] leading-[1.45]";

/** Maps a room number to approximate normalized position (%) inside the Section tile and Moves diagram */
function roomLinkTarget(n: number): { secX: number; secY: number; moveIdx: number; siteX: number; siteY: number; label: string } {
  if ([3, 4, 5].includes(n)) return { secX: 30, secY: 64, moveIdx: 1, siteX: 34, siteY: 56, label: "West Living Wing" };
  if ([6, 7, 8, 9, 10, 11].includes(n)) return { secX: 19, secY: 64, moveIdx: 0, siteX: 28, siteY: 38, label: "Courtyard & Garden" };
  if ([13, 14, 15].includes(n)) return { secX: 65, secY: 66, moveIdx: 1, siteX: 64, siteY: 50, label: "East Wing" };
  if ([19, 20, 21, 22, 23, 24].includes(n)) return { secX: 73, secY: 44, moveIdx: 3, siteX: 72, siteY: 44, label: "Cantilevered Cedar Box" };
  return { secX: 49, secY: 55, moveIdx: 2, siteX: 50, siteY: 48, label: "Double-Height Hall" };
}

/* eslint-disable @next/next/no-img-element */
export function Board({ className = "", hero = "rise-00", id = "b", interactive = false }: { className?: string; hero?: string; id?: string; interactive?: boolean }) {
  const view = [-27, -17.4, 52, 32.6] as const, G = rooms.g, F = rooms.f;
  const [redline, setRedline] = useState(false);
  const [hoveredRoom, setHoveredRoom] = useState<Room | null>(null);
  const [zoomTile, setZoomTile] = useState<{ title: string; img?: string; note: string } | null>(null);

  const link = hoveredRoom ? roomLinkTarget(hoveredRoom.n) : null;
  const tileBtn = interactive ? "cursor-zoom-in transition-shadow duration-300 hover:ring-1 hover:ring-clay/70" : "";

  return (
    <div className={`board @container relative aspect-[594/841] w-full overflow-hidden bg-ivory text-char ${className}`}>
      {interactive && (
        <div className="no-print absolute right-[3%] top-[2%] z-30 flex flex-wrap items-center gap-[1cqw]">
          {hoveredRoom && link && (
            <span className="border border-clay/60 bg-ivory/92 px-[1cqw] py-[.4cqw] font-mono text-[.95cqw] text-clay shadow-sm backdrop-blur-sm">
              RM {hoveredRoom.n} · {hoveredRoom.name} ({area(hoveredRoom.r)} m²) → {link.label}
            </span>
          )}
          <button
            type="button"
            aria-pressed={redline}
            onClick={() => {
              setRedline((r) => {
                const next = !r;
                trackEvent("board_redline_toggle", { enabled: next });
                return next;
              });
              playSheetTick(0.8);
            }}
            className={`border px-[1.2cqw] py-[.45cqw] font-mono text-[1cqw] uppercase tracking-[0.06em] transition-colors ${redline ? "border-clay bg-clay text-ivory" : "border-ivory/60 bg-char/75 text-ivory hover:bg-char"}`}
          >
            {redline ? "Redline Notes: On" : "Redline Notes"}
          </button>
        </div>
      )}

      <div className="tile hero-tile absolute inset-x-0 top-0 h-[28.6%] overflow-hidden" data-from="none"><img src={film(hero)} alt="KaviQ House at dusk, seen from the lake" className="h-full w-full object-cover object-[50%_62%]" /></div>
      <div className="tile absolute left-[3%] top-[2.1%] w-[40%] text-ivory" data-from="up">
        <p className="text-[5.6cqw] leading-none tracking-[-.05em]">{house.name}</p><p className="mt-[1.1cqw] text-[1.5cqw]">{house.line}</p>
      </div>

      <div className="absolute inset-x-[3%] bottom-[2%] top-[30%] grid grid-cols-12 grid-rows-[19.6fr_23.6fr_10.2fr_18.4fr_12.2fr_16fr] gap-x-[1.8cqw] gap-y-[1.15cqw]">
        <section className="tile col-span-3 min-h-0" data-from="left"><H>Concept</H><p className={T}>{house.concept}</p><p className={`${T} mt-[1cqw] text-graphite`}>{BRAND.featured.name} · {BRAND.legalName}.</p></section>
        <section className="tile col-span-6 min-h-0" data-from="down"><H>Four moves</H><ol className="grid grid-cols-4 gap-[.9cqw]">{moves.map((m, i) => <li key={m.title} className={`transition-all duration-200 ${link && link.moveIdx === i ? "ring-1 ring-clay bg-clay/5 p-[.3cqw] -m-[.3cqw]" : link ? "opacity-45" : ""}`}><Massing at={i + 0.999} className="w-full" /><p className={`${T} mt-[.4cqw] font-semibold`}>{i + 1}. {m.title}</p><p className="text-[1cqw] leading-[1.4] text-graphite">{m.text}</p></li>)}</ol></section>
        <section className="tile col-span-3 min-h-0" data-from="right"><div className="relative h-full overflow-hidden"><H>Site plan</H><SitePlan view="-40 -30 78 62" className="w-full" /><North className="absolute right-0 top-[.5cqw] h-[2.6cqw] w-[2.6cqw]" />{link && <span aria-hidden className="absolute h-[1.2cqw] w-[1.2cqw] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-clay bg-clay/30" style={{ left: `${link.siteX}%`, top: `${link.siteY}%` }} />}</div></section>

        <section className="tile col-span-6 flex min-h-0 flex-col" data-from="left"><H note="517 m²">Ground floor</H><Plan floor="g" view={view} labels="numbers" sw={0.07} land={false} fit="xMidYMid meet" onRoom={interactive ? setHoveredRoom : undefined} highlightRoom={hoveredRoom?.n ?? null} className="min-h-0 w-full flex-1" /><p className="mt-[.3cqw] text-[.95cqw] leading-[1.45] text-graphite">{G.map((r) => `${r.n} ${r.name}`).join(",  ")}</p></section>
        <section className="tile col-span-6 flex min-h-0 flex-col" data-from="right"><H note="286 m²">First floor</H><Plan floor="f" view={view} labels="numbers" sw={0.07} land={false} fit="xMidYMid meet" onRoom={interactive ? setHoveredRoom : undefined} highlightRoom={hoveredRoom?.n ?? null} className="min-h-0 w-full flex-1" /><p className="mt-[.3cqw] text-[.95cqw] leading-[1.45] text-graphite">{F.map((r) => `${r.n} ${r.name}`).join(",  ")}. Main bedroom {area(F[7].r)} m².</p></section>

        {["South", "East", "North", "West"].map((n, i) => (
          <section
            key={n}
            onClick={interactive ? () => { playSheetTick(0.7); setZoomTile({ title: `${n} elevation`, img: `elev${i}-00`, note: "Orthographic elevation rendered directly from the 3D BIM model." }); } : undefined}
            className={`tile col-span-3 flex min-h-0 flex-col ${tileBtn}`}
            data-from={i < 2 ? "left" : "right"}
          >
            <H>{`${n} elevation`}</H>
            <div className="relative min-h-0 flex-1 overflow-hidden"><img src={film(`elev${i}-00`)} alt={`${n} elevation`} className="absolute left-1/2 top-1/2 w-[112%] max-w-none -translate-x-1/2 -translate-y-[48%]" /></div>
          </section>
        ))}

        <section
          onClick={interactive ? () => { playSheetTick(0.7); setZoomTile({ title: "Section through the fireplace", img: "sec-15", note: "9.9 m floor to ridge inside the double-height hall, exposing the chimney stack and bedroom cantilever." }); } : undefined}
          className={`tile col-span-8 flex min-h-0 flex-col ${tileBtn}`}
          data-from="left"
        >
          <H>Section through the fireplace</H>
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <img src={film("sec-15")} alt="Section through the house showing the hall, fireplace and bedrooms" className="absolute left-1/2 top-1/2 h-[212%] w-auto max-w-none -translate-x-1/2 -translate-y-[47%]" />
            {link && <span aria-hidden className="absolute h-[1.8cqw] w-[1.8cqw] -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-clay bg-clay/25" style={{ left: `${link.secX}%`, top: `${link.secY}%` }} />}
          </div>
        </section>

        <section
          onClick={interactive ? () => { playSheetTick(0.7); setZoomTile({ title: "Exploded view", img: "axo-15", note: "Three structural layers separated vertically: Zinc & stone roofs, cantilevered cedar bedrooms, and lakeside ground wing." }); } : undefined}
          className={`tile col-span-4 row-span-1 flex min-h-0 flex-col ${tileBtn}`}
          data-from="right"
        >
          <H>Exploded view</H>
          <div className="relative min-h-0 flex-1 overflow-hidden"><img src={film("axo-15")} alt="The house pulled apart into roofs, first floor and ground floor" className="absolute left-1/2 top-1/2 h-[118%] w-auto max-w-none -translate-x-[63%] -translate-y-[47%]" /></div>
        </section>

        {interiors.map((r) => (
          <section
            key={r.word}
            onClick={interactive ? () => { playSheetTick(0.7); setZoomTile({ title: r.word, img: `int${r.img}-00`, note: r.text }); } : undefined}
            className={`tile relative col-span-3 min-h-0 overflow-hidden ${tileBtn}`}
            data-from="down"
          >
            <img src={film(`int${r.img}-00`)} alt={r.alt} className="h-full w-full object-cover" />
          </section>
        ))}

        <section className="tile col-span-4 min-h-0" data-from="left"><H>Materials</H><ul className="grid grid-cols-5 gap-[.7cqw]">{materials.map((m) => <li key={m.name}><img src={asset(`/img/${m.img}-s.webp`)} alt="" className="aspect-square w-full rounded-full object-cover" /><p className="mt-[.5cqw] text-center text-[.95cqw] font-semibold leading-tight">{m.name}</p></li>)}</ul><ul className="mt-[1.1cqw] grid grid-cols-2 gap-x-[1cqw] gap-y-[.6cqw]">{climate.map((c) => <li key={c.name} className="flex items-center gap-[.6cqw] text-[.98cqw] leading-tight"><Icon name={c.icon} className="h-[2.2cqw] w-[2.2cqw] shrink-0" />{c.name}</li>)}</ul></section>
        <section className="tile col-span-5 flex min-h-0 flex-col" data-from="down"><H note="not to scale">Eaves detail</H><div className="flex min-h-0 flex-1 gap-[1.2cqw]"><Detail id={id} open={0.32} className="h-full w-[55%]" /><ol className="grid content-center gap-[.35cqw] text-[.98cqw] leading-tight">{layers.map((l, i) => <li key={l.name}>{i + 1}. {l.name}</li>)}</ol></div></section>
        <section className="tile col-span-3 min-h-0 overflow-hidden bg-char p-[1.3cqw] text-ivory" data-from="right"><p className="text-[1.9cqw] leading-tight tracking-[-.03em]">Drawn once, shown everywhere.</p><p className="mt-[.9cqw] text-[1.02cqw] leading-[1.45] text-sand">Every plan, section and picture on this board comes from one 3D model.</p></section>
      </div>

      {/* Architect's Redline Markup Overlay */}
      {redline && (
        <svg viewBox="0 0 594 841" className="pointer-events-none absolute inset-0 z-20 h-full w-full" aria-hidden>
          <g fill="none" stroke="#9B3A24" strokeWidth="1.2" opacity="0.9">
            {/* Structural axis grid across plans & section */}
            <line x1="168" y1="360" x2="168" y2="660" strokeDasharray="4 4" />
            <line x1="428" y1="360" x2="428" y2="660" strokeDasharray="4 4" />
            <circle cx="305" cy="145" r="56" strokeDasharray="6 3" />
            <path d="M270 112 L305 64 L340 112" strokeWidth="1.6" />
            <ellipse cx="145" cy="458" rx="44" ry="28" strokeWidth="1.4" />
            <path d="M188 450 Q245 430 288 452" markerEnd="url(#rl-arrow)" />
            <ellipse cx="458" cy="442" rx="48" ry="26" strokeWidth="1.4" />
            <path d="M235 612 C255 572 285 572 285 612" strokeWidth="1.5" />
            <rect x="405" y="568" width="160" height="84" strokeDasharray="3 3" />
          </g>
          <g fill="#9B3A24" fontFamily="monospace" fontSize="9.5" fontWeight="700" stroke="#F4F1EA" strokeWidth="2.4" paintOrder="stroke">
            <text x="366" y="138">48° STANDING-SEAM GABLE</text>
            <text x="366" y="150" fontSize="8">RIDGE +10.4M · HEARTH STACK</text>
            <text x="64" y="424">COURTYARD LIGHT WELL</text>
            <text x="415" y="410">5.6M TIMBER CANTILEVER</text>
            <text x="195" y="566">WARM AIR STACK VENTILATION ↑</text>
            <text x="408" y="562">3-LAYER AXO DECOMPOSITION</text>
          </g>
        </svg>
      )}

      {/* Brass Loupe / Tile Zoom Inspector */}
      {zoomTile && (
        <div className="no-print absolute inset-0 z-40 flex items-center justify-center bg-char/85 p-[4cqw] backdrop-blur-sm" onClick={() => setZoomTile(null)}>
          <div className="max-w-[84%] border border-ivory/30 bg-ivory p-[2cqw] text-char shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-[1.2cqw] flex items-center justify-between gap-4 border-b border-char/20 pb-[.8cqw]">
              <div>
                <p className="font-mono text-[1cqw] uppercase tracking-[0.06em] text-clay">A1 Sheet Inspector</p>
                <h4 className="text-[2.2cqw] font-semibold leading-tight">{zoomTile.title}</h4>
              </div>
              <button type="button" onClick={() => setZoomTile(null)} className="border border-char px-[1.2cqw] py-[.4cqw] font-mono text-[1.1cqw] hover:bg-char hover:text-ivory">Close</button>
            </div>
            {zoomTile.img && <img src={film(zoomTile.img)} alt={zoomTile.title} className="max-h-[54svh] w-full object-contain bg-white" />}
            <p className="mt-[1cqw] text-[1.35cqw] text-graphite">{zoomTile.note}</p>
          </div>
        </div>
      )}
    </div>
  );
}
