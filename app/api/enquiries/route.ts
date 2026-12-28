import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { check } from "@/lib/enquiry";

export const runtime = "nodejs";
// A light brake per server instance. The database adds a lasting limit per address.
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now(), list = (recent.get(ip) ?? []).filter((t) => now - t < 600_000);
  list.push(now); recent.set(ip, list); if (recent.size > 5000) recent.clear();
  return list.length > 5;
}
const reply = (status: number, body: object) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });

export async function POST(req: Request) {
  const origin = req.headers.get("origin"), host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return reply(403, { message: "Send enquiries from the studio's own website." });
  if (Number(req.headers.get("content-length") ?? 0) > 20_000) return reply(413, { message: "That message is too long. Shorten the description and try again." });
  if (tooMany(req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown")) return reply(429, { message: "Several enquiries came from here in a short time. Wait ten minutes and try again." });

  const result = check(await req.json().catch(() => null));
  if (!result.ok) return reply(422, { errors: result.errors, message: "Some answers need another look." });
  const { website, ...enquiry } = result.data;
  if (website) return reply(400, { message: "This enquiry could not be accepted." });

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const mail = process.env.RESEND_API_KEY;
  const to = process.env.ENQUIRY_TO;
  const from = process.env.ENQUIRY_FROM;
  const webhook = process.env.ENQUIRY_WEBHOOK_URL;

  const hasDb = Boolean(url && key);
  const hasEmail = Boolean(mail && to && from);
  const hasWebhook = Boolean(webhook);

  if (!hasDb && !hasEmail && !hasWebhook) {
    return reply(503, {
      fallbackReady: true,
      message: "Backend storage is awaiting keys. Use the 1-click Email or WhatsApp option below to send your configured brief immediately.",
    });
  }

  const delivered: string[] = [];

  if (hasDb && url && key) {
    const { error } = await createClient(url, key, { auth: { persistSession: false } }).from("enquiries").insert(enquiry);
    if (error) {
      console.error("enquiry db error", error.code);
      if (!hasEmail && !hasWebhook) {
        return reply(502, { message: "Your enquiry could not be saved. Try again in a minute or send directly by email." });
      }
    } else {
      delivered.push("supabase");
    }
  }

  if (hasEmail && mail && to && from) {
    const text = Object.entries(enquiry).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
    const mailOk = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${mail}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        reply_to: enquiry.email,
        subject: `New enquiry: ${enquiry.type}, ${enquiry.location}`.replace(/[\r\n]+/g, " "),
        text,
      }),
    })
      .then((r) => r.ok)
      .catch(() => false);
    if (mailOk) delivered.push("resend");
    else console.error("enquiry email failed");
  }

  if (hasWebhook && webhook) {
    const hookOk = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source: "architecture-studio", receivedAt: new Date().toISOString(), enquiry }),
    })
      .then((r) => r.ok)
      .catch(() => false);
    if (hookOk) delivered.push("webhook");
  }

  if (delivered.length === 0) {
    return reply(502, { fallbackReady: true, message: "Delivery providers failed to respond. Use the direct email button below so nothing is lost." });
  }

  return reply(201, { ok: true, channels: delivered });
}
