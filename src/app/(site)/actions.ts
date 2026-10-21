"use server";

import { randomBytes } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { compact } from "@/lib/models";
import { allowSubmission, isBot } from "@/lib/public-forms";
import { provinces } from "@/app/admin/(panel)/chapters/options";
import { departments, donationCauses, donationMethods, MAX_DONATION, MIN_DONATION } from "@/lib/content";
import { MAX_AGE, MIN_AGE, regex, rules, yearsAgo } from "@/lib/form-rules";

export type PublicFormState = {
  ok?: boolean;
  error?: string;
  // Per-field messages and the submitted values, so the form can show errors and refill itself.
  fieldErrors?: Record<string, string[] | undefined>;
  values?: Record<string, string>;
} | undefined;

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
// Required free text with a minimum length.
const req = (min: number, max: number, what: string) => text(max).min(min, `Enter ${what} (at least ${min} characters).`);
const name = z.string().trim().regex(regex("name"), rules.name.message);
const city = z.string().trim().regex(regex("city"), rules.city.message);
const phone = z.string().trim().regex(regex("phone"), rules.phone.message);
const email = z.string().trim().toLowerCase().email("Enter a valid email, e.g. name@gmail.com.").max(120);
const province = z.enum(provinces, { message: "Select your province." });

const contactSchema = z.object({
  name,
  email,
  phone,
  topic: req(2, 80, "a topic"),
  message: text(5000).min(20, "Your message is too short (at least 20 characters)."),
});

export async function submitContact(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  if (isBot(form)) return { ok: true };
  const p = contactSchema.safeParse(Object.fromEntries(form));
  const values = Object.fromEntries([...form].filter(([k, v]) => typeof v === "string" && k !== "website")) as Record<string, string>;
  if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors, values };
  if (!(await allowSubmission("contact"))) return { error: "Too many messages from your connection. Please try again later.", values };
  await (await db()).collection("messages").insertOne({ ...compact(p.data), status: "new", read: false, notes: [], createdAt: new Date() });
  return { ok: true };
}

const applicationSchema = z.object({
  kind: z.enum(["member", "volunteer"]),
  name,
  email,
  phone,
  city,
  province,
  dateOfBirth: z.coerce.date({ message: "Enter your date of birth." })
    .min(new Date(yearsAgo(MAX_AGE)), `Age must be under ${MAX_AGE}.`)
    .refine((d) => d <= new Date(yearsAgo(MIN_AGE)), `You must be at least ${MIN_AGE} years old.`),
  profession: req(2, 120, "your profession"),
  education: req(2, 120, "your education"),
  skills: req(5, 500, "your skills and interests"),
  department: z.enum(departments as [string, ...string[]], { message: "Choose a department." }),
  chapterPreference: city,
  // Only the volunteer form asks these; members send empty values.
  availability: text(120),
  experience: text(1000),
  consent: z.literal("on", { message: "Please accept the privacy notice." }),
});

export async function submitApplication(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  if (isBot(form)) return { ok: true };
  const p = applicationSchema
    .refine((a) => a.kind !== "volunteer" || a.availability.length >= 3, { path: ["availability"], message: "Enter your availability (at least 3 characters)." })
    .refine((a) => a.kind !== "volunteer" || a.experience.length >= 2, { path: ["experience"], message: "Enter your experience, or write \"None\"." })
    .safeParse({ dateOfBirth: "", profession: "", education: "", skills: "", chapterPreference: "", availability: "", experience: "", ...Object.fromEntries(form), consent: form.get("consent") ?? undefined });
  const values = Object.fromEntries([...form].filter(([k, v]) => typeof v === "string" && k !== "website")) as Record<string, string>;
  if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors, values };
  const col = (await db()).collection("applications");
  // One open or approved application per email per kind.
  if (await col.findOne({ kind: p.data.kind, email: p.data.email, status: { $ne: "rejected" } }, { projection: { _id: 1 } })) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { email: ["We already have an application with this email. Our team will contact you."] }, values };
  }
  if (!(await allowSubmission("application"))) return { error: "Too many submissions from your connection. Please try again later.", values };
  const { consent: _, ...data } = p.data;
  await col.insertOne({ ...compact(data), consentAt: new Date(), status: "pending", active: false, createdAt: new Date() });
  return { ok: true };
}

const chapterRequestSchema = z.object({
  name,
  email,
  phone,
  city,
  province,
  profession: req(2, 120, "your profession"),
  teamSize: z.coerce.number({ message: "Enter a number." }).int("Enter a whole number.").min(1, "Enter at least 1.").max(500, "Enter 500 or fewer."),
  plan: text(2000).min(20, "Tell us a little more about your plan (at least 20 characters)."),
  consent: z.literal("on", { message: "Please accept the privacy notice." }),
});

export async function submitChapterRequest(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  if (isBot(form)) return { ok: true };
  const values = Object.fromEntries([...form].filter(([k, v]) => typeof v === "string" && k !== "website")) as Record<string, string>;
  const p = chapterRequestSchema.safeParse({ ...values, consent: form.get("consent") ?? undefined });
  if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors, values };
  const col = (await db()).collection("chapterRequests");
  if (await col.findOne({ email: p.data.email, status: { $in: ["pending", "under_review"] } }, { projection: { _id: 1 } })) {
    return { error: "Please fix the highlighted fields.", fieldErrors: { email: ["We already have an open chapter request with this email. Our team will contact you."] }, values };
  }
  if (!(await allowSubmission("chapter"))) return { error: "Too many submissions from your connection. Please try again later.", values };
  const { consent: _, ...data } = p.data;
  await col.insertOne({ ...compact(data), consentAt: new Date(), status: "pending", createdAt: new Date() });
  return { ok: true };
}

const donationSchema = z.object({
  project: z.enum(donationCauses.map((c) => c.slug) as [string, ...string[]], { message: "Choose a project to support." }),
  name,
  whatsapp: phone,
  amount: z.coerce.number({ message: "Enter the amount in rupees." }).int("Enter a whole number of rupees.")
    .min(MIN_DONATION, `The smallest amount is PKR ${MIN_DONATION}.`).max(MAX_DONATION, `For amounts over PKR ${MAX_DONATION.toLocaleString("en-PK")}, please contact us.`),
  method: z.enum(donationMethods, { message: "Choose how you sent the money." }),
  reference: text(60),
});

// Records the donation and opens its receipt. Payment is checked by the finance team, so it starts as pending.
export async function submitDonation(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  if (isBot(form)) return { ok: true };
  const values = Object.fromEntries([...form].filter(([k, v]) => typeof v === "string" && k !== "website")) as Record<string, string>;
  const p = donationSchema.safeParse({ reference: "", ...values, amount: values.amount?.replace(/[,\s]/g, "") });
  if (!p.success) return { error: "Please fix the highlighted fields.", fieldErrors: z.flattenError(p.error).fieldErrors, values };
  if (!(await allowSubmission("donation"))) return { error: "Too many submissions from your connection. Please try again later.", values };
  const d = await db();
  const { project: slug, ...data } = p.data;
  const [counter, project] = await Promise.all([
    d.collection<{ _id: string; seq: number }>("counters").findOneAndUpdate({ _id: "donationReceipt" }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after" }),
    // Links the donation to the admin project with the same slug, when there is one.
    d.collection("projects").findOne({ slug }, { projection: { _id: 1 } }),
  ]);
  const createdAt = new Date();
  const token = randomBytes(16).toString("base64url");
  await d.collection("donations").insertOne(compact({
    ...data,
    receiptNo: `HM-${createdAt.getFullYear()}-${String(counter!.seq).padStart(5, "0")}`,
    token,
    projectSlug: slug,
    projectTitle: donationCauses.find((c) => c.slug === slug)!.title,
    projectId: project?._id,
    status: "pending",
    createdAt,
  }));
  redirect(`/donate/receipt/${token}`);
}
