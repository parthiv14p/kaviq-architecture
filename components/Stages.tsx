"use client";
import { useRef, useState } from "react";
import { asset } from "@/lib/asset";
import { stages } from "@/lib/house";
import { calm, gsap, ScrollTrigger, useGSAP } from "@/lib/motion";
import { Lines } from "./Reveal";
import { useTilt } from "./tilt";

/** How a project runs, told with the same house: drawn, framed, closed and lit. The picture changes with a straight wipe. */
export function Stages() {
  const root = useRef<HTMLElement>(null), [on, setOn] = useState(0);
  useGSAP(() => {
    gsap.utils.toArray<HTMLElement>(".stage").forEach((el, i) => {
      ScrollTrigger.create({ trigger: el, start: () => (window.innerWidth < 768 ? "top 72%" : "top 50%"), end: () => (window.innerWidth < 768 ? "bottom 72%" : "bottom 50%"), onToggle: (t) => t.isActive && setOn(i) });
      if (!calm()) gsap.from(el.querySelectorAll(".rise"), { autoAlpha: 0, y: 36, duration: 0.9, stagger: 0.09, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 58%" } });
    });
  }, { scope: root });
  useTilt(root, "figure", 6);
  return (
    <section ref={root} id="process" data-tone="ivory" className="relative bg-ivory pt-[16svh]">
      <div className="gutter pb-[2svh]"><Lines className="max-w-[11em] text-display">A drawing becomes a home in four stages.</Lines></div>
      <div className="gutter grid gap-x-[5vw] md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="max-md:order-2">{stages.map((s, i) => (
          <div key={s.title} className="stage flex min-h-[86svh] flex-col justify-center max-md:min-h-[62svh] max-md:justify-start max-md:pt-10">
            <p className="rise text-title tabular-nums text-graphite">Stage {i + 1}</p><h3 className="rise mt-2 max-w-[10em] text-heading">{s.title}</h3><p className="rise mt-5 max-w-[42ch] text-lead">{s.text}</p>
            <ul className="mt-6 grid gap-2">{s.gives.map((g) => <li key={g} className="rise flex items-center gap-4 font-semibold"><span aria-hidden className="h-px w-7 bg-char" />{g}</li>)}</ul>
          </div>))}</div>
        <div className="max-md:sticky max-md:top-0 max-md:z-10 max-md:order-1 max-md:-mx-5 max-md:bg-ivory max-md:pt-[56px]">
          <figure className="sticky top-[17svh] h-[66svh] overflow-hidden max-md:static max-md:h-[34svh]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {stages.map((s, i) => <img key={s.img} src={asset(`/film/wide/${s.img}.webp`)} alt={i === on ? s.alt : ""} aria-hidden={i !== on} loading="lazy" className="absolute inset-0 h-full w-full object-cover object-[66%_50%] transition-[clip-path] duration-700 ease-cut" style={{ clipPath: i <= on ? "inset(0 0 0 0)" : "inset(0 0 0 100%)" }} />)}
          </figure>
        </div>
      </div>
    </section>
  );
}
