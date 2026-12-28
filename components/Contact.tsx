"use client";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { enquiryTypes, studio, timelines } from "@/lib/content";
import { check, type Enquiry, type FieldErrors } from "@/lib/enquiry";
import { hasServer } from "@/lib/router";
import { BriefBuilder, type SpatialBrief } from "./BriefBuilder";
import { Footer } from "./Footer";
import { Lines } from "./Reveal";

type Status = "idle" | "sending" | "sent" | "failed";
export function Contact() {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({}), [status, setStatus] = useState<Status>("idle"), [message, setMessage] = useState("");
  const [brief, setBrief] = useState<SpatialBrief>({ site: "Lakeside", form: "Gable Pavilion", material: "Zinc", areaSqm: 360 });

  const focusFirst = (e: FieldErrors) => { const k = Object.keys(e)[0]; if (k) form.current?.querySelector<HTMLElement>(`[name="${k}"]`)?.focus(); };
  async function send(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const raw = Object.fromEntries(new FormData(form.current!));
    if (!String(raw.area ?? "").trim()) raw.area = `${brief.areaSqm} m²`;
    if (String(raw.description ?? "").trim()) {
      raw.description = `${raw.description}\n\n[Spatial Brief: ${brief.site}, ${brief.form}, ${brief.material}, ${brief.areaSqm} m²]`;
    }
    const r = check(raw);
    if (!r.ok) { setErrors(r.errors); setStatus("idle"); return focusFirst(r.errors); }
    setErrors({}); setStatus("sending"); setMessage("");
    const offline = `Your enquiry was not sent. The form is not connected yet. Write to ${studio.email} instead.`;
    if (!hasServer) { setStatus("failed"); return setMessage("This is a preview, so nothing was sent. Your answers are complete and the form is ready to connect."); }
    try {
      const res = await fetch("/api/enquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(r.data) });
      const body = (await res.json().catch(() => ({}))) as { errors?: FieldErrors; message?: string };
      if (res.ok) { form.current?.reset(); return setStatus("sent"); }
      setStatus("failed");
      if (body.errors) { setErrors(body.errors); focusFirst(body.errors); }
      setMessage(body.message ?? offline);
    } catch { setStatus("failed"); setMessage("Your enquiry was not sent. Check your connection and try again. Your answers are still here."); }
  }
  // clear a message as soon as its field is put right
  const recheck = (name: keyof Enquiry) => { if (!errors[name]) return; const r = check(Object.fromEntries(new FormData(form.current!))); setErrors((old) => ({ ...old, [name]: r.ok ? undefined : r.errors[name] })); };

  const F = ({ name, label, optional, children, wide }: { name: keyof Enquiry; label: string; optional?: boolean; wide?: boolean; children: (a: Record<string, unknown>) => ReactNode }) => (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={name} className="mb-2 block font-medium">{label}{optional && <span className="font-normal text-graphite"> (optional)</span>}</label>
      {children({ id: name, name, className: "field", "aria-invalid": errors[name] ? true : undefined, "aria-describedby": errors[name] ? `${name}-e` : undefined, onChange: () => recheck(name) })}
      {errors[name] && <p id={`${name}-e`} className="mt-2 text-note text-clay">{errors[name]}</p>}
    </div>
  );

  return (
    <>
      <section data-tone="ivory" className="gutter bg-ivory pb-[16svh] pt-[clamp(110px,18svh,190px)]">
        <Lines as="h1" now className="max-w-[10em] text-display">Tell us about the place.</Lines>
        <div className="mt-[6svh]"><BriefBuilder brief={brief} onChange={setBrief} /></div>
        <div className="mt-[8svh] grid gap-y-16 md:grid-cols-12 md:gap-x-6">
          {status === "sent" ? (
            <div role="status" className="md:col-span-8"><h2 className="text-heading">Your enquiry has arrived.</h2><p className="mt-5 max-w-[46ch] text-lead">It is saved with the studio. We will reply to the email address you gave.</p><button type="button" className="btn btn-line mt-8" onClick={() => setStatus("idle")}>Send another enquiry</button></div>
          ) : (
            <form ref={form} noValidate onSubmit={send} className="grid gap-x-6 gap-y-8 sm:grid-cols-2 md:col-span-8">
              {F({ name: "name", label: "Name", children: (a) => <input {...a} autoComplete="name" /> })}
              {F({ name: "email", label: "Email", children: (a) => <input {...a} type="email" autoComplete="email" inputMode="email" /> })}
              {F({ name: "phone", label: "Phone", optional: true, children: (a) => <input {...a} type="tel" autoComplete="tel" /> })}
              {F({ name: "location", label: "Project location", children: (a) => <input {...a} placeholder="City or site address" /> })}
              {F({ name: "type", label: "Project type", children: (a) => <select {...a} defaultValue=""><option value="" disabled>Choose one</option>{enquiryTypes.map((t) => <option key={t}>{t}</option>)}</select> })}
              {F({ name: "timeline", label: "When would you like to start?", children: (a) => <select {...a} defaultValue=""><option value="" disabled>Choose one</option>{timelines.map((t) => <option key={t}>{t}</option>)}</select> })}
              {F({ name: "area", label: "Approximate area", optional: true, children: (a) => <input {...a} placeholder="For example 220 m²" /> })}
              {F({ name: "budget", label: "Estimated budget", optional: true, children: (a) => <input {...a} /> })}
              {F({ name: "description", label: "What would you like to build or change?", wide: true, children: (a) => <textarea {...a} rows={6} /> })}
              <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
              <div className="flex flex-col items-start gap-4 sm:col-span-2">
                <button type="submit" className="btn" aria-disabled={status === "sending"}>{status === "sending" ? "Sending your enquiry" : "Send enquiry"}</button>
                <p role="alert" className={`max-w-[60ch] ${message ? "text-clay" : ""}`}>{message}</p>
              </div>
            </form>
          )}
          <aside id="details" className="md:col-span-3 md:col-start-10">
            <h2 className="text-title">The studio</h2>
            <address className="mt-4 not-italic leading-loose">
              <a href={`mailto:${studio.email}`} className="link font-medium">{studio.email}</a>
              <br />
              <a href={studio.website} target="_blank" rel="noreferrer" className="link">kaviqstudio.vercel.app ↗</a>
              <br />
              <a href={studio.instagram} target="_blank" rel="noreferrer" className="link">IG {studio.igHandle} ↗</a>
              <br />
              {studio.phone}<br />{studio.address}<br />{studio.city}
            </address>
            <div className="mt-6 border border-char/20 bg-white p-4">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-clay">Consultations</p>
              <p className="mt-1.5 text-note text-graphite">Studio meetings in person or via architectural model walkthroughs worldwide.</p>
            </div>
          </aside>
        </div>
      </section>
      <Footer />
    </>
  );
}
