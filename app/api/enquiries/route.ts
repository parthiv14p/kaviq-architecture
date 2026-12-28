import { createClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { check } from "@/lib/enquiry";

export const runtime = "nodejs";
// A light brake per server instance. The database adds a lasting limit per address, see the migration.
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

  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return reply(503, { message: "Your enquiry was not sent. The form is not connected yet, so please contact the studio directly." });
  const { error } = await createClient(url, key, { auth: { persistSession: false } }).from("enquiries").insert(enquiry);
  if (error) {
    console.error("enquiry not saved", error.code);
    return reply(502, { message: "Your enquiry was not saved. Try again in a minute. Your answers are still here." });
  }
  // The enquiry is safe at this point. A failed email is logged and does not turn success into an error.
  const mail = process.env.RESEND_API_KEY, to = process.env.ENQUIRY_TO, from = process.env.ENQUIRY_FROM;
  if (mail && to && from) {
    const text = Object.entries(enquiry).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n");
    await fetch("https://api.resend.com/emails", { method: "POST", headers: { Authorization: `Bearer ${mail}`, "Content-Type": "application/json" }, body: JSON.stringify({ from, to, reply_to: enquiry.email, subject: `New enquiry: ${enquiry.type}, ${enquiry.location}`.replace(/[\r\n]+/g, " "), text }) })
      .then((r) => { if (!r.ok) console.error("enquiry email failed", r.status); }).catch(() => console.error("enquiry email failed"));
  }
  return reply(201, { ok: true });
}
