"use server";

import { z } from "zod";
import { db } from "@/lib/db";
import { allowSubmission, isBot } from "@/lib/public-forms";

export type PublicFormState = { ok?: boolean; error?: string } | undefined;

const text = (max: number) => z.string().trim().max(max);
const phone = z.string().trim().regex(/^[+\d][\d\s-]{6,19}$/, "Enter a valid phone number.");

const contactSchema = z.object({
  name: text(80).min(2, "Enter your name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  phone: z.union([z.literal(""), phone]),
  city: text(80),
  topic: text(80).min(1),
  message: text(5000).min(10, "Your message is too short."),
});

export async function submitContact(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  if (isBot(form)) return { ok: true };
  const p = contactSchema.safeParse({ city: "", ...Object.fromEntries(form) });
  if (!p.success) return { error: p.error.issues[0].message };
  if (!(await allowSubmission("contact"))) return { error: "Too many messages from your connection. Please try again later." };
  await (await db()).collection("messages").insertOne({ ...p.data, status: "new", read: false, notes: [], createdAt: new Date() });
  return { ok: true };
}

const applicationSchema = z.object({
  kind: z.enum(["member", "volunteer"]),
  name: text(80).min(2, "Enter your full name."),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  phone,
  city: text(80).min(2, "Enter your city."),
  province: text(60).min(2, "Select your province."),
  dateOfBirth: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.date().max(new Date(), "Date of birth cannot be in the future.").optional()),
  profession: text(120),
  education: text(120),
  skills: text(500),
  department: text(80).min(1, "Choose a department."),
  chapterPreference: text(80),
  availability: text(120),
  experience: text(1000),
  consent: z.literal("on", { message: "Please accept the privacy notice." }),
});

export async function submitApplication(_prev: PublicFormState, form: FormData): Promise<PublicFormState> {
  if (isBot(form)) return { ok: true };
  const p = applicationSchema.safeParse({ dateOfBirth: "", profession: "", education: "", skills: "", chapterPreference: "", availability: "", experience: "", ...Object.fromEntries(form), consent: form.get("consent") ?? undefined });
  if (!p.success) return { error: p.error.issues[0].message };
  const col = (await db()).collection("applications");
  // One open or approved application per email per kind.
  if (await col.findOne({ kind: p.data.kind, email: p.data.email, status: { $ne: "rejected" } }, { projection: { _id: 1 } })) {
    return { error: "We already have an application with this email. Our team will contact you." };
  }
  if (!(await allowSubmission("application"))) return { error: "Too many submissions from your connection. Please try again later." };
  const { consent: _, ...data } = p.data;
  await col.insertOne({ ...data, consentAt: new Date(), status: "pending", active: false, createdAt: new Date() });
  return { ok: true };
}
