"use client";
import { asset } from "@/lib/asset";
import { area, climate, house, interiors, layers, materials, moves, rooms } from "@/lib/house";
import { Detail, FRAME, Icon, Massing, North, Plan, SitePlan } from "./Drawings";

/**
 * The whole project on one upright A1 sheet. Every size is in cqw (a share of the board's own width),
 * so the same board works as a thumbnail, a full-screen view and a printed PDF.
 */
const film = (n: string) => asset(`/film/wide/${n}.webp`);
const H = ({ children, note }: { children: string; note?: string }) => <h3 className="mb-[.7cqw] border-t border-char pt-[.55cqw] text-[1.35cqw] font-semibold leading-tight">{children}{note && <span className="ml-[.8cqw] font-normal text-graphite">{note}</span>}</h3>;
const T = "text-[1.12cqw] leading-[1.45]";
/* eslint-disable @next/next/no-img-element */
export function Board({ className = "", hero = "rise-00", id = "b" }: { className?: string; hero?: string; id?: string }) {
  const view = [-27, -17.4, 52, 32.6] as const, G = rooms.g, F = rooms.f;
  return (
    <div className={`board @container relative aspect-[594/841] w-full overflow-hidden bg-ivory text-char ${className}`}>
      <div className="tile hero-tile absolute inset-x-0 top-0 h-[28.6%] overflow-hidden" data-from="none"><img src={film(hero)} alt="Vesper House at dusk, seen from the lake" className="h-full w-full object-cover object-[50%_62%]" /></div>
      <div className="tile absolute left-[3%] top-[2.1%] w-[40%] text-ivory" data-from="up">
        <p className="text-[5.6cqw] leading-none tracking-[-.05em]">{house.name}</p><p className="mt-[1.1cqw] text-[1.5cqw]">{house.line}</p>
      </div>

      <div className="absolute inset-x-[3%] bottom-[2%] top-[30%] grid grid-cols-12 grid-rows-[19.6fr_23.6fr_10.2fr_18.4fr_12.2fr_16fr] gap-x-[1.8cqw] gap-y-[1.15cqw]">
        <section className="tile col-span-3 min-h-0" data-from="left"><H>Concept</H><p className={T}>{house.concept}</p><p className={`${T} mt-[1cqw] text-graphite`}>Imagined by the studio. Not a built project.</p></section>
        <section className="tile col-span-6 min-h-0" data-from="down"><H>Four moves</H><ol className="grid grid-cols-4 gap-[.9cqw]">{moves.map((m, i) => <li key={m.title}><Massing at={i + 0.999} className="w-full" /><p className={`${T} mt-[.4cqw] font-semibold`}>{i + 1}. {m.title}</p><p className="text-[1cqw] leading-[1.4] text-graphite">{m.text}</p></li>)}</ol></section>
        <section className="tile col-span-3 min-h-0" data-from="right"><div className="relative h-full overflow-hidden"><H>Site plan</H><SitePlan view="-40 -30 78 62" className="w-full" /><North className="absolute right-0 top-[.5cqw] h-[2.6cqw] w-[2.6cqw]" /></div></section>

        <section className="tile col-span-6 flex min-h-0 flex-col" data-from="left"><H note="517 m²">Ground floor</H><Plan floor="g" view={view} labels="numbers" sw={0.07} land={false} fit="xMidYMid meet" className="min-h-0 w-full flex-1" /><p className="mt-[.3cqw] text-[.95cqw] leading-[1.45] text-graphite">{G.map((r) => `${r.n} ${r.name}`).join(",  ")}</p></section>
        <section className="tile col-span-6 flex min-h-0 flex-col" data-from="right"><H note="286 m²">First floor</H><Plan floor="f" view={view} labels="numbers" sw={0.07} land={false} fit="xMidYMid meet" className="min-h-0 w-full flex-1" /><p className="mt-[.3cqw] text-[.95cqw] leading-[1.45] text-graphite">{F.map((r) => `${r.n} ${r.name}`).join(",  ")}. Main bedroom {area(F[7].r)} m².</p></section>

        {["South", "East", "North", "West"].map((n, i) => <section key={n} className="tile col-span-3 flex min-h-0 flex-col" data-from={i < 2 ? "left" : "right"}><H>{`${n} elevation`}</H><div className="relative min-h-0 flex-1 overflow-hidden"><img src={film(`elev${i}-00`)} alt={`${n} elevation`} className="absolute left-1/2 top-1/2 w-[112%] max-w-none -translate-x-1/2 -translate-y-[48%]" /></div></section>)}

        <section className="tile col-span-8 flex min-h-0 flex-col" data-from="left"><H>Section through the fireplace</H><div className="relative min-h-0 flex-1 overflow-hidden"><img src={film("sec-15")} alt="Section through the house showing the hall, fireplace and bedrooms" className="absolute left-1/2 top-1/2 h-[212%] w-auto max-w-none -translate-x-1/2 -translate-y-[47%]" /></div></section>
        <section className="tile col-span-4 row-span-1 flex min-h-0 flex-col" data-from="right"><H>Exploded view</H><div className="relative min-h-0 flex-1 overflow-hidden"><img src={film("axo-15")} alt="The house pulled apart into roofs, first floor and ground floor" className="absolute left-1/2 top-1/2 h-[118%] w-auto max-w-none -translate-x-[63%] -translate-y-[47%]" /></div></section>

        {interiors.map((r) => <section key={r.word} className="tile relative col-span-3 min-h-0 overflow-hidden" data-from="down"><img src={film(`int${r.img}-00`)} alt={r.alt} className="h-full w-full object-cover" /></section>)}

        <section className="tile col-span-4 min-h-0" data-from="left"><H>Materials</H><ul className="grid grid-cols-5 gap-[.7cqw]">{materials.map((m) => <li key={m.name}><img src={asset(`/img/${m.img}-s.webp`)} alt="" className="aspect-square w-full rounded-full object-cover" /><p className="mt-[.5cqw] text-center text-[.95cqw] font-semibold leading-tight">{m.name}</p></li>)}</ul><ul className="mt-[1.1cqw] grid grid-cols-2 gap-x-[1cqw] gap-y-[.6cqw]">{climate.map((c) => <li key={c.name} className="flex items-center gap-[.6cqw] text-[.98cqw] leading-tight"><Icon name={c.icon} className="h-[2.2cqw] w-[2.2cqw] shrink-0" />{c.name}</li>)}</ul></section>
        <section className="tile col-span-5 flex min-h-0 flex-col" data-from="down"><H note="not to scale">Eaves detail</H><div className="flex min-h-0 flex-1 gap-[1.2cqw]"><Detail id={id} open={0.32} className="h-full w-[55%]" /><ol className="grid content-center gap-[.35cqw] text-[.98cqw] leading-tight">{layers.map((l, i) => <li key={l.name}>{i + 1}. {l.name}</li>)}</ol></div></section>
        <section className="tile col-span-3 min-h-0 overflow-hidden bg-char p-[1.3cqw] text-ivory" data-from="right"><p className="text-[1.9cqw] leading-tight tracking-[-.03em]">Drawn once, shown everywhere.</p><p className="mt-[.9cqw] text-[1.02cqw] leading-[1.45] text-sand">Every plan, section and picture on this board comes from one 3D model.</p></section>
      </div>
    </div>
  );
}
