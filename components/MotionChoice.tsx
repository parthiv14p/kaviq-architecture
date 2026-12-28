"use client";
import { useEffect, useState } from "react";
import { chooseMotion } from "@/lib/calm";

/** Shown only when the device has asked for less movement, so nobody thinks the site is broken. */
export function MotionNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => { const h = document.documentElement; let chosen: string | null = null; try { chosen = localStorage.getItem("motion"); } catch { /* storage may be closed */ } setShow(h.hasAttribute("data-calm") && !chosen); }, []);
  if (!show) return null;
  return (
    <div role="region" aria-label="Motion setting" className="fixed right-[clamp(12px,2vw,28px)] top-[76px] z-[60] w-[min(21rem,calc(100vw-24px))] border border-char bg-ivory p-5 text-char">
      <p className="font-semibold">Motion is off</p>
      <p className="mt-1 text-note text-graphite">Your device asks websites for less movement, so you are seeing still pictures. This story is made to move.</p>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1"><button type="button" className="btn" onClick={() => chooseMotion(true)}>Turn on motion</button><button type="button" className="tap font-semibold" onClick={() => { try { localStorage.setItem("motion", "off"); } catch { /* fine, it only closes */ } setShow(false); }}><span className="link">Keep it still</span></button></div>
    </div>
  );
}

/** A quiet switch in the footer to change your mind later. */
export function MotionSwitch() {
  const [calm, setCalm] = useState<boolean | null>(null);
  useEffect(() => setCalm(document.documentElement.hasAttribute("data-calm")), []);
  if (calm === null) return null;
  return <button type="button" className="tap" onClick={() => chooseMotion(calm)}><span className="link">{calm ? "Turn on motion" : "Turn off motion"}</span></button>;
}
