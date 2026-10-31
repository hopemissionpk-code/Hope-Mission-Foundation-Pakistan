// Validation for admin portal forms. Shared by the Next server actions and (later) the Express API.
// Relative .ts imports keep it loadable by plain Node.
import { ObjectId } from "mongodb";
import { z } from "zod";
import { provinces } from "../../app/admin/(panel)/chapters/options.ts";
import { taskPriorities, taskStatuses } from "../../app/admin/(panel)/tasks/options.ts";
import { roles } from "../auth/roles.ts";
import { departments } from "../content.ts";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
  otp: z.string().trim().max(20).optional().default(""),
});

const messageStatuses = ["new", "in_progress", "resolved", "spam"] as const;
export const messageUpdateSchema = z.object({
  status: z.enum(messageStatuses),
  assignedTo: z.string(),
  note: z.string().trim().max(2000),
  read: z.enum(["true", "false"]),
});

// Only these fields are ever read from a task form, so nothing else (creator, chapter, dates) can be posted.
export const taskSchema = z.object({
  title: z.string().trim().min(3, "Title must be at least 3 characters.").max(140),
  description: z.string().trim().max(5000),
  status: z.enum(taskStatuses, { message: "Choose a status." }),
  priority: z.enum(taskPriorities, { message: "Choose a priority." }),
  assigneeId: z.string().refine((v) => v === "" || ObjectId.isValid(v), "Invalid assignee."),
  dueDate: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Invalid due date.")]),
  category: z.string().trim().max(60),
  // Fundraising target in PKR; tasks marked public show as cards on the home page.
  goal: z.union([z.literal(""), z.string().regex(/^\d{1,9}$/, "Goal must be a whole number of rupees.")]).optional(),
  raised: z.union([z.literal(""), z.string().regex(/^\d{1,9}$/, "Raised must be a whole number of rupees.")]).optional(),
  public: z.union([z.literal(""), z.literal("on")]).optional(),
  // A photo resized to JPEG in the browser, sent as a data URL; about 1.1 MB of image at most.
  photoData: z.union([z.literal(""), z.string().max(1_500_000, "Photo is too large.").regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/, "Photo must be an image.")]).optional(),
  removePhoto: z.union([z.literal(""), z.literal("on")]).optional(),
});
export const taskStatusSchema = z.object({ status: z.enum(taskStatuses, { message: "Choose a status." }) });
export const taskCommentSchema = z.object({ text: z.string().trim().min(1, "Write a comment first.").max(2000) });

export const donationUpdateSchema = z.object({
  status: z.enum(["pending", "verified", "rejected"]),
  note: z.string().trim().max(2000),
});

// Decision on a member/volunteer application or a chapter request.
export const decisionSchema = z.object({
  status: z.enum(["under_review", "approved", "rejected"]),
  reason: z.string().trim().max(500),
});

export const applicationEditSchema = z.object({
  phone: z.string().trim().min(7).max(20),
  email: z.string().trim().toLowerCase().email(),
  city: z.string().trim().min(2).max(80),
  department: z.enum(departments as [string, ...string[]]),
  chapterId: z.string(),
  expiresAt: z.string(),
});

export const chapterSchema = z.object({
  name: z.string().trim().min(3).max(120),
  city: z.string().trim().min(2).max(80),
  province: z.enum(provinces),
  address: z.string().trim().max(300),
  phone: z.string().trim().max(30),
  email: z.union([z.literal(""), z.string().trim().email()]),
  establishedAt: z.preprocess((v) => (v === "" ? undefined : v), z.coerce.date().optional()),
  status: z.enum(["active", "inactive"]),
  duplicateException: z.literal("on").optional().transform(Boolean),
  published: z.literal("on").optional().transform(Boolean),
});

const projectStatuses = ["planned", "ongoing", "completed", "archived"] as const;
const optInt = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.number().int().min(0).max(10_000_000_000).optional());
const optDate = z.preprocess((v) => (v === "" || v == null ? undefined : v), z.coerce.date().optional());
const lines = z.string().transform((s) => s.split("\n").map((l) => l.trim()).filter(Boolean));

export const projectSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug may only use lowercase letters, numbers and dashes."),
    summary: z.string().trim().min(10).max(300),
    description: z.string().trim().max(10_000),
    objectives: lines,
    department: z.string().trim().max(80),
    city: z.string().trim().max(80),
    location: z.string().trim().max(160),
    startDate: optDate,
    endDate: optDate,
    status: z.enum(projectStatuses),
    targetBeneficiaries: optInt,
    actualBeneficiaries: optInt,
    budget: optInt, // whole PKR; integers avoid float rounding
    coverImage: z.union([z.literal(""), z.string().url().max(500)]),
    videoLinks: lines.pipe(z.array(z.string().url()).max(10)),
    featured: z.literal("on").optional().transform(Boolean),
    published: z.literal("on").optional().transform(Boolean),
  })
  .refine((p) => !p.startDate || !p.endDate || p.endDate >= p.startDate, { path: ["endDate"], message: "End date cannot be before start date." });

export const adminCreateSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().toLowerCase().email(),
  role: z.enum(roles),
  password: z.string().min(12, "Temporary password must be at least 12 characters.").max(200),
  chapterId: z.string(),
});

export const adminUpdateSchema = z.object({ id: z.string().refine(ObjectId.isValid), role: z.enum(roles), active: z.enum(["true", "false"]), chapterId: z.string() });
