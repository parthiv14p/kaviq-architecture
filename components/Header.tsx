"use client";
import { useEffect, useRef, useState } from "react";
import { BRAND } from "@/lib/brand";
import { studio } from "@/lib/content";
import { usePathname } from "@/lib/router";
import { ensureSoundAwake, isSoundOn, playSheetTick, subscribeSound, toggleSound } from "@/lib/sound";
import { KaviQMark } from "./BrandMark";
import { A, useSite } from "./Shell";

const navItems = [
  { code: "01", label: "Projects", href: "/projects" },
  { code: "02", label: "Work", href: "/#projects" },
  { code: "03", label: "Approach", href: "/#studio" },
  { code: "04", label: "Board", href: "/#board" },
  { code: "05", label: "Services", href: "/#services" },
] as const;

export function Header() {
  const bar = useRef<HTMLElement>(null), menu = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [sound, setSound] = useState(false);
  const [toneState, setToneState] = useState("clear");
  const path = usePathname(), { hold } = useSite();

  useEffect(() => {
    setSound(isSoundOn());
    const unsub = subscribeSound(setSound);
    const wake = () => ensureSoundAwake();
    window.addEventListener("pointerdown", wake, { passive: true });
    return () => { unsub(); window.removeEventListener("pointerdown", wake); };
  }, []);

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
      if (next !== tone) {
        el.dataset.tone_ = tone = next;
        setToneState(next);
      }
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

  const isDark = toneState === "clear-dark" || toneState === "char";

  const soundBtn = (
    <button
      type="button"
      onClick={() => void toggleSound()}
      aria-pressed={sound}
      aria-label={sound ? "Mute spatial sound" : "Enable spatial sound"}
      className={`inline-flex min-h-[34px] items-center gap-2 border px-2.5 font-mono text-[0.68rem] uppercase tracking-[0.08em] backdrop-blur-md transition-colors ${
        isDark
          ? "border-ivory/25 bg-char/65 text-ivory hover:border-ivory"
          : "border-char/20 bg-ivory/80 text-char hover:border-char"
      }`}
    >
      <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={`w-[2px] transition-all duration-300 ${sound ? "animate-pulse bg-clay" : "bg-current opacity-65"}`}
            style={{ height: sound ? `${[8, 12, 9][i]}px` : "3px", animationDelay: `${i * 140}ms` }}
          />
        ))}
      </span>
      <span className="max-sm:hidden">{sound ? "Sound On" : "Sound"}</span>
    </button>
  );

  return (
    <>
      <header
        ref={bar}
        className="site-bar gutter fixed inset-x-0 top-0 z-50 grid grid-cols-[1fr_auto] items-center gap-4 py-2.5 md:grid-cols-[1fr_auto_1fr]"
        onFocus={() => { if (bar.current) bar.current.dataset.away = "false"; }}
      >
        {/* Left: Monogram + Identity + Architectural Datum */}
        <div className="flex items-center justify-self-start">
          <A
            href="/"
            onClick={() => playSheetTick(0.6)}
            className="tap group gap-2.5 text-[1.15rem] font-semibold tracking-[-0.03em]"
          >
            <KaviQMark className="h-6 w-6 shrink-0 transition-transform duration-500 ease-cut group-hover:scale-105" />
            <span>{studio.name}</span>
          </A>
          <span className="mx-3 hidden h-3.5 w-px bg-current opacity-20 xl:inline-block" aria-hidden />
          <span className="hidden font-mono text-[0.65rem] uppercase tracking-[0.09em] opacity-65 xl:inline">
            {BRAND.featured.datumLabel}
          </span>
        </div>

        {/* Center: Frosted Architectural Capsule with Indexed Links */}
        <nav
          aria-label="Main"
          className={`hidden items-center gap-1 border px-2 py-1 backdrop-blur-md transition-colors md:flex ${
            isDark
              ? "border-ivory/20 bg-char/70 text-ivory"
              : "border-char/15 bg-ivory/82 text-char shadow-[0_6px_24px_rgba(0,0,0,0.04)]"
          }`}
        >
          {navItems.map((item) => {
            const isActive = item.href === path || (item.href === "/projects" && path.startsWith("/projects"));
            return (
              <A
                key={item.code}
                href={item.href}
                onClick={() => playSheetTick(0.6)}
                className={`group relative flex items-baseline gap-1.5 px-3 py-1.5 text-[0.86rem] font-medium transition-colors ${
                  isActive ? "text-clay" : "opacity-85 hover:opacity-100"
                }`}
              >
                <span className={`font-mono text-[0.58rem] tracking-[0.06em] ${isActive ? "text-clay" : "opacity-45 group-hover:text-clay group-hover:opacity-100"}`}>
                  {item.code}
                </span>
                <span className="link link-off">{item.label}</span>
              </A>
            );
          })}
        </nav>

        {/* Right: Sound + Primary CTA / Mobile Menu */}
        <div className="flex items-center justify-self-end gap-2">
          <div className="hidden items-center gap-2 md:flex">
            {soundBtn}
            <A
              href="/contact"
              onClick={() => playSheetTick(0.7)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 border px-3.5 font-mono text-[0.68rem] font-semibold uppercase tracking-[0.08em] transition-colors ${
                isDark
                  ? "border-ivory bg-ivory text-char hover:bg-sand"
                  : "border-char bg-char text-ivory hover:bg-clay hover:border-clay"
              }`}
            >
              <span>Start Project</span>
              <span aria-hidden>→</span>
            </A>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            {soundBtn}
            <button
              type="button"
              className={`inline-flex min-h-[34px] items-center gap-1.5 border px-3 font-mono text-[0.7rem] uppercase tracking-[0.08em] backdrop-blur-md ${
                isDark ? "border-ivory/25 bg-char/75 text-ivory" : "border-char/20 bg-ivory/85 text-char"
              }`}
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen(true)}
            >
              <span>Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Full-Screen Architectural Mobile Drawer */}
      <dialog ref={menu} aria-label="Menu" className="lightbox" onClose={() => { setOpen(false); hold(false); }}>
        <div className="gutter flex h-full flex-col justify-between py-4 pb-8">
          <div className="flex items-center justify-between border-b border-graphite/60 pb-4">
            <span className="inline-flex items-center gap-2.5 text-[1.15rem] font-semibold tracking-[-0.03em]">
              <KaviQMark className="h-6 w-6" />
              <span>{studio.name}</span>
            </span>
            <button
              type="button"
              className="border border-graphite px-3 py-1 font-mono text-[0.72rem] uppercase tracking-[0.08em] text-ivory hover:border-ivory"
              onClick={() => setOpen(false)}
            >
              Close [ESC]
            </button>
          </div>

          <nav aria-label="Menu" className="my-auto flex flex-col">
            {[...navItems, { code: "06", label: "Contact & Brief", href: "/contact" }].map((item) => (
              <A
                key={item.code}
                href={item.href}
                onClick={() => { setOpen(false); playSheetTick(0.7); }}
                className="flex items-baseline gap-4 border-b border-graphite/60 py-3.5 text-[clamp(1.8rem,7vw,2.5rem)] leading-tight tracking-[-0.04em] hover:text-sand"
              >
                <span className="font-mono text-[0.75rem] tracking-[0.08em] text-clay">{item.code}</span>
                <span>{item.label}</span>
              </A>
            ))}
          </nav>

          <div className="flex flex-wrap items-end justify-between gap-4 border-t border-graphite/60 pt-4 font-mono text-[0.72rem] uppercase tracking-[0.07em] text-sand">
            <div>
              <p className="text-ivory">{studio.email}</p>
              <p className="mt-0.5 text-stone">{studio.igHandle} · {BRAND.websiteHost}</p>
            </div>
            <A href="/contact" onClick={() => setOpen(false)} className="btn btn-inv !min-h-[40px] !px-4 text-[0.8rem]">
              Start a Project →
            </A>
          </div>
        </div>
      </dialog>
    </>
  );
}
