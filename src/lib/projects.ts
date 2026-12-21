import { cacheTag } from "next/cache";
import { publicProjects } from "@/lib/admin/projects";
import { db } from "@/lib/db";

// Published projects for the public pages; the admin project actions refresh the "projects" tag on every save.
export async function cachedProjects() {
  "use cache";
  cacheTag("projects");
  return publicProjects(await db());
}
