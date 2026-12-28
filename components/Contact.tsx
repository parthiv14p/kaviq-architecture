"use client";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { trackEvent } from "@/lib/analytics";
import { BRAND } from "@/lib/brand";
import { enquiryTypes, studio, timelines } from "@/lib/content";
import { check, type Enquiry, type FieldErrors } from "@/lib/enquiry";
import { hasServer } from "@/lib/router";
import { BriefBuilder, type SpatialBrief } from "./BriefBuilder";
import { Footer } from "./Footer";
import { Lines } from "./Reveal";

type Status = "idle" | "sending" | "sent" | "failed";

export function Contact() {
  const form = useRef<HTMLFormElement>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>("idle");
  const [message, setMessage] = useState("");
  const [fallbackMode, setFallbackMode] = useState(false);
  const [brief, setBrief] = useState<SpatialBrief>({ site: "Lakeside", form: "Gable Pavilion", material: "Zinc", areaSqm: 360 });

  const focusFirst = (e: FieldErrors) => {
    const k = Object.keys(e)[0];
    if (k) form.current?.querySelector<HTMLElement>(`[name="${k}"]`)?.focus();
  };

  const buildDirectSummary = () => {
    const raw = form.current ? Object.fromEntries(new FormData(form.current)) : {};
    const lines = [
      `Hello ${BRAND.shortName} Studio,`,
      "",
      `Spatial Brief: ${brief.site} · ${brief.form} · ${brief.material} · ${brief.areaSqm} m²`,
      raw.name ? `Name: ${String(raw.name)}` : "",
      raw.location ? `Location: ${String(raw.location)}` : "",
      raw.type ? `Type: ${String(raw.type)}` : "",
      raw.timeline ? `Timeline: ${String(raw.timeline)}` : "",
      raw.budget ? `Budget: ${String(raw.budget)}` : "",
      raw.description ? `\nProject Notes:\n${String(raw.description)}` : "",
    ].filter(Boolean);
    return lines.join("\n");
  };

  const mailtoHref = () => {
    const subject = encodeURIComponent(`Project Enquiry — ${brief.form} (${brief.areaSqm} m²)`);
    const body = encodeURIComponent(buildDirectSummary());
    return `mailto:${studio.email}?subject=${subject}&body=${body}`;
  };

  const whatsappHref = BRAND.whatsappNumber
    ? `https://wa.me/${BRAND.whatsappNumber.replace(/\D/g, "")}?text=${encodeURIComponent(
        `Hi ${BRAND.shortName}, I configured a ${brief.areaSqm} m² ${brief.form} (${brief.site}, ${brief.material}) brief on your site and would like to discuss a commission.`
      )}`
    : "";

  async function send(e: FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const raw = Object.fromEntries(new FormData(form.current!));
    if (!String(raw.area ?? "").trim()) raw.area = `${brief.areaSqm} m²`;
    if (String(raw.description ?? "").trim()) {
      raw.description = `${raw.description}\n\n[Spatial Brief: ${brief.site}, ${brief.form}, ${brief.material}, ${brief.areaSqm} m²]`;
    }
    const r = check(raw);
    if (!r.ok) {
      setErrors(r.errors);
      setStatus("idle");
      return focusFirst(r.errors);
    }
    setErrors({});
    setStatus("sending");
    setMessage("");
    setFallbackMode(false);
    const offline = `Direct email app fallback is ready below, or write directly to ${studio.email}.`;
    if (!hasServer) {
      setStatus("failed");
      setFallbackMode(true);
      return setMessage("Preview build detected — click below to send this pre-filled brief via your email app.");
    }
    try {
      const res = await fetch("/api/enquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(r.data),
      });
      const body = (await res.json().catch(() => ({}))) as {
        errors?: FieldErrors;
        message?: string;
        fallbackReady?: boolean;
      };
      if (res.ok) {
        form.current?.reset();
        trackEvent("enquiry_submitted", { type: r.data.type, area: brief.areaSqm });
        return setStatus("sent");
      }
      setStatus("failed");
      if (body.fallbackReady || res.status === 503) setFallbackMode(true);
      if (body.errors) {
        setErrors(body.errors);
        focusFirst(body.errors);
      }
      setMessage(body.message ?? offline);
    } catch {
      setStatus("failed");
      setFallbackMode(true);
      setMessage("Could not reach the server. Your answers are saved here — send via Email below.");
    }
  }

  const recheck = (name: keyof Enquiry) => {
    if (!errors[name]) return;
    const r = check(Object.fromEntries(new FormData(form.current!)));
    setErrors((old) => ({ ...old, [name]: r.ok ? undefined : r.errors[name] }));
  };

  const F = ({ name, label, optional, children, wide }: { name: keyof Enquiry; label: string; optional?: boolean; wide?: boolean; children: (a: Record<string, unknown>) => ReactNode }) => (
    <div className={wide ? "sm:col-span-2" : ""}>
      <label htmlFor={name} className="mb-2 block font-medium">
        {label}
        {optional && <span className="font-normal text-graphite"> (optional)</span>}
      </label>
      {children({
        id: name,
        name,
        className: "field",
        "aria-invalid": errors[name] ? true : undefined,
        "aria-describedby": errors[name] ? `${name}-e` : undefined,
        onChange: () => recheck(name),
      })}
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
            <div role="status" className="md:col-span-8">
              <h2 className="text-heading">Your enquiry has arrived.</h2>
              <p className="mt-5 max-w-[46ch] text-lead">
                It is saved with {BRAND.legalName}. We will reply to the email address you gave within two working days.
              </p>
              <button type="button" className="btn btn-line mt-8" onClick={() => setStatus("idle")}>
                Send another enquiry
              </button>
            </div>
          ) : (
            <form ref={form} noValidate onSubmit={send} className="grid gap-x-6 gap-y-8 sm:grid-cols-2 md:col-span-8">
              {F({ name: "name", label: "Name", children: (a) => <input {...a} autoComplete="name" /> })}
              {F({ name: "email", label: "Email", children: (a) => <input {...a} type="email" autoComplete="email" inputMode="email" /> })}
              {F({ name: "phone", label: "Phone", optional: true, children: (a) => <input {...a} type="tel" autoComplete="tel" /> })}
              {F({ name: "location", label: "Project location", children: (a) => <input {...a} placeholder="City or site address" /> })}
              {F({
                name: "type",
                label: "Project type",
                children: (a) => (
                  <select {...a} defaultValue="">
                    <option value="" disabled>Choose one</option>
                    {enquiryTypes.map((t) => <option key={t}>{t}</option>)}
                  </select>
                ),
              })}
              {F({
                name: "timeline",
                label: "When would you like to start?",
                children: (a) => (
                  <select {...a} defaultValue="">
                    <option value="" disabled>Choose one</option>
                    {timelines.map((t) => <option key={t}>{t}</option>)}
                  </select>
                ),
              })}
              {F({ name: "area", label: "Approximate area", optional: true, children: (a) => <input {...a} placeholder={`For example ${brief.areaSqm} m²`} /> })}
              {F({ name: "budget", label: "Estimated budget", optional: true, children: (a) => <input {...a} placeholder="Optional construction budget" /> })}
              {F({ name: "description", label: "What would you like to build or change?", wide: true, children: (a) => <textarea {...a} rows={6} /> })}
              <div aria-hidden className="absolute -left-[9999px]">
                <label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
              </div>
              <div className="flex flex-col items-start gap-4 sm:col-span-2">
                <div className="flex flex-wrap items-center gap-4">
                  <button type="submit" className="btn" aria-disabled={status === "sending"}>
                    {status === "sending" ? "Sending your enquiry" : "Send enquiry"}
                  </button>
                  <a
                    href={mailtoHref()}
                    onClick={() => trackEvent("direct_channel_click", { channel: "email" })}
                    className="tap font-mono text-[0.76rem] uppercase tracking-[0.06em] underline underline-offset-4"
                  >
                    Open in Email App ↗
                  </a>
                </div>
                {message && <p role="alert" className="max-w-[60ch] text-clay">{message}</p>}
                {fallbackMode && (
                  <div className="flex flex-wrap gap-3 border border-clay/35 bg-white p-4">
                    <a
                      href={mailtoHref()}
                      onClick={() => trackEvent("direct_channel_click", { channel: "fallback_email" })}
                      className="btn !min-h-[40px] !px-4 text-note"
                    >
                      Send Pre-Filled Brief via Email →
                    </a>
                    {whatsappHref && (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => trackEvent("direct_channel_click", { channel: "whatsapp" })}
                        className="btn btn-line !min-h-[40px] !px-4 text-note"
                      >
                        Send via WhatsApp ↗
                      </a>
                    )}
                  </div>
                )}
              </div>
            </form>
          )}
          <aside id="details" className="md:col-span-3 md:col-start-10">
            <h2 className="text-title">The studio</h2>
            <address className="mt-4 not-italic leading-loose">
              <a href={`mailto:${studio.email}`} className="link font-medium">{studio.email}</a>
              <br />
              <a href={studio.website} target="_blank" rel="noreferrer" className="link">{BRAND.websiteHost} ↗</a>
              <br />
              <a href={studio.instagram} target="_blank" rel="noreferrer" className="link">IG {studio.igHandle} ↗</a>
              <br />
              {studio.phone}<br />{studio.address}<br />{studio.city}
            </address>
            <div className="mt-6 border border-char/20 bg-white p-4">
              <p className="font-mono text-[0.72rem] uppercase tracking-[0.08em] text-clay">Direct Channels</p>
              <p className="mt-1.5 text-note text-graphite">
                Studio meetings in person or via architectural model walkthroughs worldwide.
              </p>
              <div className="mt-3 flex flex-col gap-2 font-mono text-[0.7rem] uppercase tracking-[0.07em]">
                {BRAND.bookingUrl ? (
                  <a
                    href={BRAND.bookingUrl}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackEvent("direct_channel_click", { channel: "booking_call" })}
                    className="btn !min-h-[38px] justify-center text-center"
                  >
                    Book 20-Min Call ↗
                  </a>
                ) : (
                  <a
                    href={mailtoHref()}
                    onClick={() => trackEvent("direct_channel_click", { channel: "sidebar_email" })}
                    className="border border-char/25 px-3 py-2 text-center hover:border-char"
                  >
                    Request Discovery Call ↗
                  </a>
                )}
                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => trackEvent("direct_channel_click", { channel: "whatsapp_sidebar" })}
                    className="border border-char/25 px-3 py-2 text-center hover:border-char"
                  >
                    WhatsApp Studio ↗
                  </a>
                )}
              </div>
            </div>
          </aside>
        </div>
      </section>
      <Footer />
    </>
  );
}
