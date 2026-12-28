"use client";
import { studio } from "@/lib/content";
import { MotionSwitch } from "./MotionChoice";
import { A } from "./Shell";
export function Footer() {
  const social = [["Instagram", studio.instagram], ["LinkedIn", studio.linkedin]].filter(([, u]) => u);
  return (
    <footer data-tone="char" className="relative bg-char text-ivory">
      <div className="gutter grid gap-10 border-t border-graphite pb-10 pt-16 md:grid-cols-12">
        <p className="max-w-[34ch] text-lead md:col-span-5">{studio.about}</p>
        <nav aria-label="Footer" className="flex flex-col items-start md:col-span-3">
          {[["Projects", "/#projects"], ["Approach", "/#studio"], ["Board", "/#board"], ["How we work", "/#process"], ["Services", "/#services"], ["Contact", "/contact"]].map(([t, h]) => <A key={t} href={h} className="tap"><span className="link link-off">{t}</span></A>)}
        </nav>
        <address className="not-italic leading-[2.4] md:col-span-4">{studio.address}<br />{studio.phone}<br />{studio.email}{social.map(([n, u]) => <span key={n}><br /><a href={u} className="link" rel="noreferrer">{n}</a></span>)}</address>
      </div>
      <p aria-hidden className="gutter select-none overflow-clip whitespace-nowrap text-[clamp(3rem,12.6vw,15rem)] font-medium leading-[1.05] tracking-[-0.07em]">{studio.name}</p>
      <div className="gutter flex flex-wrap items-center justify-between gap-x-8 py-6 text-note text-sand"><span>© {new Date().getFullYear()} {studio.name}</span><span className="flex flex-wrap gap-x-7"><MotionSwitch /><A href="/privacy#credits" className="tap"><span className="link">Image credits</span></A><A href="/privacy" className="tap"><span className="link">Privacy Policy</span></A></span></div>
    </footer>
  );
}
