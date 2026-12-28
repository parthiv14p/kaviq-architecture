import * as z from "zod";
export const enquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your name.").max(120),
  email: z.string().trim().max(200).check(z.email("Enter an email address we can reply to, such as name@example.com.")),
  phone: z.string().trim().max(40).regex(/^[+()\d\s.-]*$/, "Use digits, spaces and + only.").optional().default(""),
  location: z.string().trim().min(2, "Tell us the city or site address.").max(200),
  type: z.string("Choose the closest type of project.").trim().min(1, "Choose the closest type of project.").max(60),
  area: z.string().trim().max(60).optional().default(""),
  budget: z.string().trim().max(60).optional().default(""),
  timeline: z.string("Choose a rough start date.").trim().min(1, "Choose a rough start date.").max(60),
  description: z.string().trim().min(20, "Write a sentence or two, at least 20 characters.").max(4000),
  website: z.string().max(200).optional().default(""), // hidden from people; only bots fill it in
});
export type Enquiry = z.infer<typeof enquirySchema>;
export type FieldErrors = Partial<Record<keyof Enquiry, string>>;
export function check(data: unknown): { ok: true; data: Enquiry } | { ok: false; errors: FieldErrors } {
  const r = enquirySchema.safeParse(data);
  if (r.success) return { ok: true, data: r.data };
  const errors: FieldErrors = {};
  for (const i of r.error.issues) { const k = i.path[0] as keyof Enquiry; errors[k] ??= i.message; }
  return { ok: false, errors };
}
