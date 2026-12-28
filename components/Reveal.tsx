"use client";
import { useRef, type ElementType, type ReactNode } from "react";
import { calm, gsap, SplitText, useGSAP } from "@/lib/motion";
import { useSite } from "./Shell";

/** Headline that rises line by line out of the ground it stands on. */
export function Lines({ as: Tag = "h2", children, className = "", now = false, delay = 0 }: { as?: ElementType; children: ReactNode; className?: string; now?: boolean; delay?: number }) {
  const ref = useRef<HTMLElement>(null), { onEnter } = useSite();
  useGSAP((_, safe) => {
    if (calm()) return;
    const el = ref.current!;
    gsap.set(el, { visibility: "hidden" });
    const run = safe!(() => {
      SplitText.create(el, {
        type: "lines", mask: "lines", autoSplit: true, linesClass: "pb-[0.12em] -mb-[0.12em]",
        onSplit: (s) => { gsap.set(el, { visibility: "visible" }); return gsap.from(s.lines, { yPercent: 112, duration: 1.15, stagger: 0.1, delay, ease: "power4.out", scrollTrigger: now ? undefined : { trigger: el, start: "top 86%" } }); },
      });
    });
    if (now) onEnter(run as () => void); else run();
  }, { scope: ref });
  return <Tag ref={ref} className={className}>{children}</Tag>;
}

/** Lettering that comes into focus one character at a time, and goes out of focus again when `on` is false. */
export function Focus({ as: Tag = "p", lines, on, className = "" }: { as?: ElementType; lines: { text: string; className?: string }[]; on: boolean; className?: string }) {
  const ref = useRef<HTMLElement>(null), first = useRef(true);
  useGSAP(() => {
    const ch = ref.current!.querySelectorAll("[data-ch]");
    if (calm()) { gsap.set(ref.current, { autoAlpha: on ? 1 : 0 }); return; }
    if (first.current) { first.current = false; gsap.set(ch, { opacity: 0, filter: "blur(10px)" }); }
    gsap.to(ch, on ? { opacity: 1, filter: "blur(0px)", duration: 0.32, stagger: 0.014, ease: "power2.out", overwrite: true } : { opacity: 0, filter: "blur(10px)", duration: 0.22, ease: "power1.in", overwrite: true });
  }, { dependencies: [on], scope: ref });
  return (
    <Tag ref={ref} className={className} aria-label={lines.map((l) => l.text).join(" ")}>
      {lines.map((l) => <span key={l.text} aria-hidden className={`block ${l.className ?? ""}`}>{l.text.split(" ").map((w, i) => <span key={i} className="inline-block whitespace-pre">{[...w].map((c, k) => <span key={k} data-ch className="inline-block">{c}</span>)}{" "}</span>)}</span>)}
    </Tag>
  );
}
