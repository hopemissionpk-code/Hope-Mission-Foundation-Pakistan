import { cacheTag } from "next/cache";
import ProjectSlider from "@/components/ProjectSlider";
import { publicTargets } from "@/lib/admin/tasks";
import { projects } from "@/lib/content";
import { db } from "@/lib/db";

// Ongoing projects from the admin task planner, which refreshes the "targets" tag on every save.
// grid: the full page layout; otherwise the home page slider, which falls back to the static projects.
export async function cachedTargets() {
  "use cache";
  cacheTag("targets");
  return publicTargets(await db());
}

export default async function Targets({ grid }: { grid?: boolean }) {
  const targets = await cachedTargets();
  if (!targets.length) return grid ? <p className="text-center text-muted">No ongoing projects right now. Please check back soon.</p> : <ProjectSlider projects={projects} />;
  const goal = targets.reduce((s, t) => s + t.goal, 0);
  const raised = targets.reduce((s, t) => s + t.raised, 0);
  return (
    <>
      <p className="mb-8 text-center text-sm font-semibold text-navy">
        Total target <span className="font-extrabold">Rs {goal.toLocaleString("en-PK")}</span> · Raised <span className="font-extrabold text-green">Rs {raised.toLocaleString("en-PK")}</span>
      </p>
      <ProjectSlider projects={targets} targets grid={grid} />
    </>
  );
}
