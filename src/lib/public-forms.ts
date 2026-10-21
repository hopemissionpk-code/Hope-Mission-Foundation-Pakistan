import "server-only";
import { createHash } from "node:crypto";
import { headers } from "next/headers";
import { db } from "@/lib/db";

const MAX_PER_HOUR = 5;

// Returns false when this visitor has sent too many forms recently. Stores only a hash of the IP.
export async function allowSubmission(form: string): Promise<boolean> {
  const h = await headers();
  const ip = h.get("x-forwarded-for")?.split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  const key = createHash("sha256").update(`${form}:${ip}`).digest("hex");
  const col = (await db()).collection("publicSubmissions");
  if ((await col.countDocuments({ key })) >= MAX_PER_HOUR) return false;
  await col.insertOne({ key, at: new Date() });
  return true;
}

// Hidden "website" field: humans leave it empty, most bots fill it.
export const isBot = (form: FormData) => Boolean(form.get("website"));
