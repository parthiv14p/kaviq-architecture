"use client";
import { useRef } from "react";
import { asset } from "@/lib/asset";
import { calm, gsap, useGSAP } from "@/lib/motion";

const isExternal = (name: string) =>
  name.startsWith("http://") || name.startsWith("https://") || name.startsWith("/");

export const src = (name: string, small = false) =>
  isExternal(name) ? name : asset(`/img/${name}${small ? "-s" : ""}.webp`);

export function Img({ name, alt, sizes = "100vw", eager, className = "" }: { name: string; alt: string; sizes?: string; eager?: boolean; className?: string }) {
  const url = src(name);
  const srcSet = isExternal(name) ? undefined : `${src(name, true)} 800w, ${url} 1600w`;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} srcSet={srcSet} sizes={sizes} alt={alt} loading={eager ? "eager" : "lazy"} decoding="async" fetchPriority={eager ? "high" : undefined} className={className} />;
}

/** Drawing and building in one frame. Scroll draws the line across; the mouse can take hold of it. */
export function CutImage({ name, alt, className = "", sizes, drift = 7 }: { name: string; alt: string; className?: string; sizes?: string; drift?: number }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    const el = root.current!; if (calm()) return;
    const layers = el.querySelectorAll("img"), state = { c: 100, hover: 0, x: 0 };
    const paint = () => el.style.setProperty("--c", String(state.c + (state.x - state.c) * state.hover));
    paint();
    gsap.to(state, { c: 0, ease: "power1.inOut", onUpdate: paint, scrollTrigger: { trigger: el, start: "top 82%", end: "top 12%", scrub: 0.6 } });
    gsap.fromTo(layers, { yPercent: -drift, scale: 1 + drift / 48 }, { yPercent: drift, scale: 1 + drift / 48, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const follow = gsap.quickTo(state, "x", { duration: 0.5, ease: "power3", onUpdate: paint });
    const at = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    const enter = (e: PointerEvent) => { state.x = at(e) < 50 ? 0 : state.c; gsap.to(state, { hover: 1, duration: 0.5, ease: "cut", onUpdate: paint }); follow(at(e)); };
    const move = (e: PointerEvent) => follow(at(e));
    const leave = () => gsap.to(state, { hover: 0, duration: 0.9, ease: "cut", onUpdate: paint });
    el.addEventListener("pointerenter", enter); el.addEventListener("pointermove", move); el.addEventListener("pointerleave", leave);
    return () => { el.removeEventListener("pointerenter", enter); el.removeEventListener("pointermove", move); el.removeEventListener("pointerleave", leave); };
  }, { scope: root });
  return (
    <div ref={root} className={`cut ${className}`}>
      <Img name={`${name}-ink`} alt="" sizes={sizes} className="fill" />
      <div className="lit"><Img name={name} alt={alt} sizes={sizes} className="fill" /></div>
      <span className="edge" aria-hidden />
    </div>
  );
}

/** A photograph that opens like a shutter and moves at its own speed. */
export function Drift({ name, alt, className = "", sizes, speed = 0, inner = 8 }: { name: string; alt: string; className?: string; sizes?: string; speed?: number; inner?: number }) {
  const root = useRef<HTMLDivElement>(null);
  useGSAP(() => {
    if (calm()) return;
    const el = root.current!, box = el.firstElementChild!, img = el.querySelector("img");
    gsap.fromTo(box, { clipPath: "inset(0% 0% 0% 100%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.1, ease: "cut", scrollTrigger: { trigger: el, start: "top 84%" } });
    gsap.fromTo(img, { yPercent: -inner, scale: 1 + inner / 45 }, { yPercent: inner, scale: 1 + inner / 45, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true } });
    if (speed) gsap.matchMedia().add("(min-width: 768px)", () => { gsap.fromTo(el, { y: () => window.innerHeight * speed }, { y: () => -window.innerHeight * speed, ease: "none", scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true } }); });
  }, { scope: root });
  return <div ref={root} className={className}><div className="h-full w-full overflow-hidden"><Img name={name} alt={alt} sizes={sizes} className="h-full w-full object-cover" /></div></div>;
}
