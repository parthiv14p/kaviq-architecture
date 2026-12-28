"use client";
import { useEffect, useRef, useState } from "react";
import { studio } from "@/lib/content";
import { usePathname } from "@/lib/router";
import { A, useSite } from "./Shell";

const items = [["Projects", "/#projects"], ["Approach", "/#studio"], ["Board", "/#board"], ["Services", "/#services"], ["Contact", "/contact"]] as const;

export function Header() {
  const bar = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const path = usePathname(), { hold } = useSite();

  // take the colour of whatever is underneath, and step aside while reading down
  useEffect(() => {
    let last = window.scrollY, raf = 0, tone = "";
    const read = () => {
      raf = 0;
      const y = window.scrollY, el = bar.current; if (!el) return;
      if (Math.abs(y - last) > 6) { el.dataset.away = String(y > last && y > window.innerHeight * 0.7); last = y; }
      let next = "clear";
      document.querySelectorAll<HTMLElement>("[data-tone]").forEach((s) => { const r = s.getBoundingClientRect(); if (r.top <= 40 && r.bottom > 40) next = s.dataset.tone!; });
      if (next !== tone) el.dataset.tone_ = tone = next;
    };
    const ask = () => { raf ||= requestAnimationFrame(read); };
    read(); const id = setInterval(ask, 400);
    window.addEventListener("scroll", ask, { passive: true }); window.addEventListener("resize", ask);
    return () => { clearInterval(id); window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); cancelAnimationFrame(raf); };
  }, [path]);

  useEffect(() => {
    const d = menu.current; if (!d) return;
    if (open && !d.open) { d.showModal(); hold(true); } else if (!open && d.open) { d.close(); hold(false); }
  }, [open, hold]);
  useEffect(() => setOpen(false), [path]);

  return (
    <>
      <header ref={bar} className="site-bar gutter fixed inset-x-0 top-0 z-50 flex items-center justify-between py-3" onFocus={() => { if (bar.current) bar.current.dataset.away = "false"; }}>
        <A href="/" className="tap text-[1.2rem] font-semibold tracking-[-0.03em]">{studio.name}</A>
        <nav aria-label="Main" className="hidden gap-9 text-[0.95rem] font-medium md:flex">
          {items.map(([t, h]) => <A key={t} href={h} className="tap"><span className="link link-off">{t}</span></A>)}
        </nav>
        <button type="button" className="tap px-1 font-medium md:hidden" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Menu</button>
      </header>
      <dialog ref={menu} aria-label="Menu" className="lightbox" onClose={() => { setOpen(false); hold(false); }}>
        <div className="gutter flex h-full flex-col justify-between py-3 pb-10">
          <div className="flex items-center justify-between"><span className="text-[1.2rem] font-semibold tracking-[-0.03em]">{studio.name}</span><button type="button" className="tap px-1 font-medium" onClick={() => setOpen(false)}>Close</button></div>
          <nav aria-label="Menu" className="flex flex-col">
            {items.map(([t, h]) => <A key={t} href={h} onClick={() => setOpen(false)} className="border-b border-graphite py-3 text-[2.6rem] leading-tight tracking-[-0.045em]">{t}</A>)}
          </nav>
          <p className="text-note text-sand">{studio.city}<br />{studio.email}</p>
        </div>
      </dialog>
    </>
  );
}
