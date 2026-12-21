// Validation for the public website forms. Shared by the Next server actions and the Express API,
// so both apply exactly the same rules. Relative .ts imports keep it loadable by plain Node.
import { z } from "zod";
import { provinces } from "../../app/admin/(panel)/chapters/options.ts";
import { cities } from "../cities.ts";
import { departments, donationMethods, MAX_DONATION, MIN_DONATION } from "../content.ts";
import { pakistanNow } from "../eligibility.ts";
import { MAX_AGE, MIN_AGE, regex, rules, yearsAgo } from "../form-rules.ts";

// Submitted string fields, without the "website" honeypot.
export type FormValues = Record<string, string>;

const text = (max: number) => z.string().trim().max(max, `Keep this under ${max} characters.`);
// Required free text with a minimum length.
const req = (min: number, max: number, what: string) => text(max).min(min, `Enter ${what} (at least ${min} characters).`);
const name = z.string().trim().regex(regex("name"), rules.name.message);
const city = z.enum(cities, { message: "Select a city from the list." });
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

const applicationSchema = z
  .object({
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
  })
  .refine((a) => a.kind !== "volunteer" || a.availability.length >= 3, { path: ["availability"], message: "Enter your availability (at least 3 characters)." })
  .refine((a) => a.kind !== "volunteer" || a.experience.length >= 2, { path: ["experience"], message: "Enter your experience, or write \"None\"." });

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

const donationSchema = z.object({
  // A cause or project slug, or the id of an ongoing project (a public admin task); checked against the db on submit.
  project: z.string({ message: "Choose a project to support." }).regex(/^[a-z0-9-]{1,90}$/, "Choose a project to support."),
  name,
  whatsapp: z.string().trim().regex(regex("whatsapp"), rules.whatsapp.message),
  amount: z.coerce.number({ message: "Enter the amount in rupees." }).int("Enter a whole number of rupees.")
    .min(MIN_DONATION, `The smallest amount is PKR ${MIN_DONATION}.`).max(MAX_DONATION, `For amounts over PKR ${MAX_DONATION.toLocaleString("en-PK")}, please contact us.`),
  method: z.enum(donationMethods, { message: "Choose how you sent the money." }),
  reference: text(60),
});

export const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"] as const;

const bloodDonorSchema = z.object({
  name,
  address: req(5, 200, "your address"),
  city,
  cnic: z.string().trim().regex(/^\d{5}-?\d{7}-?\d$/, "Enter your CNIC, e.g. 42101-1234567-1.").transform((c) => c.replace(/-/g, "")),
  age: z.coerce.number({ message: "Enter your age." }).int("Enter a whole number.").min(18, "Donors must be at least 18.").max(65, "Donors must be 65 or younger."),
  phone,
  bloodGroup: z.enum(bloodGroups, { message: "Select your blood group." }),
  // Optional: first-time donors leave it empty.
  lastDonated: z.union([z.literal(""), z.coerce.date().refine((d) => d <= pakistanNow(), "The last donation date can't be in the future.")], { message: "Enter a valid date." }).optional(),
});

const bloodCampSchema = z.object({
  name,
  phone,
  institution: req(2, 120, "your school, college, university or office"),
  city,
  date: z.coerce.date({ message: "Choose a preferred date." }).refine((d) => d >= new Date(new Date().toDateString()), "Choose a date from today onwards."),
  donors: z.coerce.number({ message: "Enter a number." }).int("Enter a whole number.").min(10, "Enter at least 10.").max(2000, "Enter 2000 or fewer."),
  note: req(3, 1000, "some details"),
});

const bloodRequestSchema = z.object({
  patientName: name,
  bloodGroup: z.enum(bloodGroups, { message: "Select the blood group needed." }),
  units: z.coerce.number({ message: "Enter a number." }).int("Enter a whole number.").min(1, "Enter at least 1.").max(20, "Enter 20 or fewer."),
  hospital: req(2, 120, "the hospital name"),
  city,
  name,
  phone,
  note: req(3, 1000, "some details"),
});

// Each parser fills the defaults the form leaves out, exactly as the server actions always have.
export const parseContact = (v: FormValues) => contactSchema.safeParse(v);
export const parseApplication = (v: FormValues) =>
  applicationSchema.safeParse({ dateOfBirth: "", profession: "", education: "", skills: "", chapterPreference: "", availability: "", experience: "", ...v, consent: v.consent ?? undefined });
export const parseChapterRequest = (v: FormValues) => chapterRequestSchema.safeParse({ ...v, consent: v.consent ?? undefined });
export const parseDonation = (v: FormValues) => donationSchema.safeParse({ reference: "", ...v, amount: v.amount?.replace(/[,\s]/g, "") });
export const parseBloodDonor = (v: FormValues) => bloodDonorSchema.safeParse(v);
// Admin edits must still save older donors, whose city was typed in and may not be in the list.
export const parseBloodDonorEdit = (v: FormValues) => bloodDonorSchema.extend({ city: z.string().trim().min(2).max(80) }).safeParse(v);
export const parseBloodCamp = (v: FormValues) => bloodCampSchema.safeParse({ note: "", ...v });
export const parseBloodRequest = (v: FormValues) => bloodRequestSchema.safeParse({ note: "", ...v });
