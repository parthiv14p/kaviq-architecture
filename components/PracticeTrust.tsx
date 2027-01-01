"use client";
import { useState } from "react";
import { BRAND } from "@/lib/brand";
import { trackEvent } from "@/lib/analytics";
import { playSheetTick } from "@/lib/sound";
import { Lines } from "./Reveal";
import { A } from "./Shell";

/**
 * Practice Leadership, Architectural Pillars, Client Endorsements, and Commission FAQs.
 * All entries read cleanly from BRAND in lib/brand.ts.
 */
export function PracticeTrust() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section id="practice" data-tone="ivory" className="gutter relative bg-ivory py-[16svh] text-char">
      {/* 1. Architectural Rigour & Recognition Pillars */}
      <div className="border-t border-char/20 pt-10">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-mono text-[0.72rem] uppercase tracking-[0.09em] text-clay">Practice Standards</p>
            <Lines className="mt-2 max-w-[14em] text-display">Built on discipline before the first pour.</Lines>
          </div>
          <A
            href="/contact"
            onClick={() => trackEvent("practice_start_project")}
            className="btn btn-line"
          >
            Commission a Study
          </A>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {BRAND.pillars.map((item) => (
            <article key={item.code} className="flex flex-col justify-between border border-char/15 bg-white p-6">
              <div>
                <div className="flex items-baseline justify-between gap-2 font-mono text-[0.72rem] uppercase tracking-[0.08em]">
                  <span className="text-clay">{item.code}</span>
                  <span className="text-graphite">{item.metric}</span>
                </div>
                <h3 className="mt-4 text-title">{item.title}</h3>
                <p className="mt-3 text-note text-graphite">{item.note}</p>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* 2. Principal Leadership & Disciplines */}
      {BRAND.team.length > 0 && (
      <div className="mt-[12svh] border-t border-char/20 pt-10">
        <p className="font-mono text-[0.72rem] uppercase tracking-[0.09em] text-clay">Studio Leadership</p>
        <div className="mt-3 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 className="text-heading">Senior partners on every drawing set.</h2>
            <p className="mt-4 max-w-[38ch] text-lead text-graphite">
              From initial massing studies through 1:5 construction detailing, every commission stays directly led by the studio’s founding architectural and technical leads.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3 lg:col-span-8">
            {BRAND.team.map((member) => (
              <div key={member.name} className="flex flex-col justify-between border-t border-char pt-4">
                <div>
                  <p className="font-mono text-[0.68rem] uppercase tracking-[0.08em] text-clay">{member.credential}</p>
                  <h3 className="mt-2 text-title">{member.name}</h3>
                  <p className="mt-1 text-note font-medium text-char/85">{member.role}</p>
                  <p className="mt-3 text-note text-graphite">{member.bio}</p>
                </div>
                <p className="mt-5 border-t border-char/15 pt-3 font-mono text-[0.66rem] uppercase tracking-[0.07em] text-graphite">
                  {member.focus}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
      )}

      {/* 3. Client Perspectives & Commission FAQs */}
      <div className="mt-[12svh] grid gap-12 border-t border-char/20 pt-10 lg:grid-cols-12">
        {BRAND.testimonials.length > 0 && (
        <div className="lg:col-span-5">
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.09em] text-clay">Commission Notes</p>
          <h2 className="mt-2 text-heading">How collaborators describe the process.</h2>
          <div className="mt-6 grid gap-5">
            {BRAND.testimonials.map((t) => (
              <blockquote key={t.projectType} className="border-l-2 border-clay bg-white p-5">
                <p className="text-note leading-relaxed text-char">“{t.quote}”</p>
                <footer className="mt-3 font-mono text-[0.68rem] uppercase tracking-[0.08em] text-graphite">
                  {t.author} · {t.projectType}
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
        )}

        <div className={BRAND.testimonials.length > 0 ? "lg:col-span-7" : "lg:col-span-12"}>
          <p className="font-mono text-[0.72rem] uppercase tracking-[0.09em] text-clay">Common Questions</p>
          <h2 className="mt-2 text-heading">Before you write to the studio.</h2>
          <ul className="mt-6">
            {BRAND.faqs.map((faq, idx) => {
              const open = openFaq === idx;
              return (
                <li key={faq.question} className="border-t border-char/20 last:border-b">
                  <h3>
                    <button
                      type="button"
                      aria-expanded={open}
                      onClick={() => {
                        setOpenFaq(open ? null : idx);
                        playSheetTick(0.65);
                      }}
                      className="flex w-full items-center justify-between gap-4 py-4 text-left font-medium text-char transition-colors hover:text-clay"
                    >
                      <span>{faq.question}</span>
                      <span
                        aria-hidden
                        className={`relative h-4 w-4 shrink-0 transition-transform duration-300 before:absolute before:left-0 before:top-1/2 before:h-px before:w-full before:bg-current after:absolute after:left-1/2 after:top-0 after:h-full after:w-px after:bg-current ${
                          open ? "rotate-45" : ""
                        }`}
                      />
                    </button>
                  </h3>
                  <div className="grow" data-open={open}>
                    <div>
                      <p className="pb-5 text-note leading-relaxed text-graphite">{faq.answer}</p>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
