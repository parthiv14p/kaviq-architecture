"use client";
import { type RefObject } from "react";
import { calm, gsap, useGSAP } from "@/lib/motion";

/** The thing turns a little towards the mouse, like a card held in the hand. Only with a mouse, never with reduced motion. */
export function useTilt(root: RefObject<HTMLElement | null>, pick: string, deg = 6) {
  useGSAP(() => {
    if (calm() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const el = root.current!.querySelector<HTMLElement>(pick)!; gsap.set(el, { transformPerspective: 1500 });
    const rx = gsap.quickTo(el, "rotationX", { duration: 0.9, ease: "power3" }), ry = gsap.quickTo(el, "rotationY", { duration: 0.9, ease: "power3" });
    const move = (e: PointerEvent) => { ry((e.clientX / innerWidth - 0.5) * 2 * deg); rx((0.5 - e.clientY / innerHeight) * 2 * deg * 0.7); }, rest = () => { rx(0); ry(0); };
    const box = root.current!; box.addEventListener("pointermove", move); box.addEventListener("pointerleave", rest);
    return () => { box.removeEventListener("pointermove", move); box.removeEventListener("pointerleave", rest); };
  }, { scope: root });
}
