"use client";
import { useEffect, useRef, useState } from "react";
import { studio } from "@/lib/content";
import { usePathname } from "@/lib/router";
import { ensureSoundAwake, isSoundOn, playSheetTick, subscribeSound, toggleSound } from "@/lib/sound";
import { KaviQMark } from "./BrandMark";
import { A, useSite } from "./Shell";

const items = [
  ["Projects", "/projects"],
  ["Featured", "/#projects"],
  ["Approach", "/#studio"],
  ["Board", "/#board"],
  ["Services", "/#services"],
  ["Contact", "/contact"],
] as const;

export function Header() {
  const bar = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const path = usePathname(), { hold } = useSite();

  useEffect(() => {
    setSound(isSoundOn());
    const unsub = subscribeSound(setSound);
    const wake = () => ensureSoundAwake();
    window.addEventListener("pointerdown", wake, { passive: true });
    return () => { unsub(); window.removeEventListener("pointerdown", wake); };
  }, []);

  // Take the colour of whatever is underneath using rAF without polling intervals
  useEffect(() => {
    let last = window.scrollY, raf = 0, tone = "";
    const read = () => {
      raf = 0;
      const y = window.scrollY, el = bar.current; if (!el) return;
      if (Math.abs(y - last) > 8) { el.dataset.away = String(y > last && y > window.innerHeight * 0.7); last = y; }
      let next = "clear";
      const sections = document.querySelectorAll<HTMLElement>("[data-tone]");
      for (let i = 0; i < sections.length; i++) {
        const s = sections[i], r = s.getBoundingClientRect();
        if (r.top <= 40 && r.bottom > 40) next = s.dataset.tone!;
      }
      if (next !== tone) el.dataset.tone_ = tone = next;
    };
    const ask = () => { raf ||= requestAnimationFrame(read); };
    read();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask, { passive: true });
    return () => { window.removeEventListener("scroll", ask); window.removeEventListener("resize", ask); cancelAnimationFrame(raf); };
  }, [path]);

  useEffect(() => {
    const d = menu.current; if (!d) return;
    if (open && !d.open) { d.showModal(); hold(true); } else if (!open && d.open) { d.close(); hold(false); }
  }, [open, hold]);
  useEffect(() => setOpen(false), [path]);

  const soundBtn = (
    <button
      type="button"
      onClick={() => void toggleSound()}
      aria-pressed={sound}
      aria-label={sound ? "Mute spatial sound" : "Enable spatial sound"}
      className="tap gap-2 font-mono text-[0.76rem] uppercase tracking-[0.08em] opacity-80 transition-opacity hover:opacity-100"
    >
      <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`w-[2px] bg-current transition-all duration-300 ${sound ? "animate-pulse" : ""}`}
            style={{ height: sound ? `${[7, 12, 9][i]}px` : "3px", animationDelay: `${i * 140}ms` }}
          />
        ))}
      </span>
      <span className="max-sm:hidden">{sound ? "Sound On" : "Sound Off"}</span>
    </button>
  );

  return (
    <>
      <header ref={bar} className="site-bar gutter fixed inset-x-0 top-0 z-50 flex items-center justify-between py-3" onFocus={() => { if (bar.current) bar.current.dataset.away = "false"; }}>
        <A href="/" onClick={() => playSheetTick(0.6)} className="tap gap-2.5 text-[1.2rem] font-semibold tracking-[-0.03em]"><KaviQMark className="h-6 w-6 shrink-0" /><span>{studio.name}</span></A>
        <nav aria-label="Main" className="hidden items-center gap-7 text-[0.95rem] font-medium md:flex">
          {items.map(([t, h]) => <A key={t} href={h} onClick={() => playSheetTick(0.6)} className="tap"><span className="link link-off">{t}</span></A>)}
          <span className="h-4 w-px bg-current opacity-20" aria-hidden />
          {soundBtn}
        </nav>
        <div className="flex items-center gap-3 md:hidden">
          {soundBtn}
          <button type="button" className="tap px-1 font-medium" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>Menu</button>
        </div>
      </header>
      <dialog ref={menu} aria-label="Menu" className="lightbox" onClose={() => { setOpen(false); hold(false); }}>
        <div className="gutter flex h-full flex-col justify-between py-3 pb-10">
          <div className="flex items-center justify-between"><span className="inline-flex items-center gap-2.5 text-[1.2rem] font-semibold tracking-[-0.03em]"><KaviQMark className="h-6 w-6" /><span>{studio.name}</span></span><button type="button" className="tap px-1 font-medium" onClick={() => setOpen(false)}>Close</button></div>
          <nav aria-label="Menu" className="flex flex-col">
            {items.map(([t, h]) => <A key={t} href={h} onClick={() => { setOpen(false); playSheetTick(0.7); }} className="border-b border-graphite py-3 text-[2.4rem] leading-tight tracking-[-0.045em]">{t}</A>)}
          </nav>
          <p className="text-note text-sand">{studio.city}<br />{studio.email}</p>
        </div>
      </dialog>
    </>
  );
}
