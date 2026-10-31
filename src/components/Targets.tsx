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

// Blood donation runs all year, so it is always listed with the month's targets (no goal bar: it is not a fundraising target).
const blood = projects.find((p) => p.slug === "blood-donation")!;
export const bloodCard = { slug: blood.slug, title: blood.title, text: blood.text, photo: blood.photo, goal: 0, raised: 0 };

export default async function Targets({ grid }: { grid?: boolean }) {
  const targets = await cachedTargets();
  if (!targets.length) return <ProjectSlider projects={grid ? [bloodCard] : projects} grid={grid} />;
  const goal = targets.reduce((s, t) => s + t.goal, 0);
  const raised = targets.reduce((s, t) => s + t.raised, 0);
  return (
    <>
      <p className="mb-8 text-center text-sm font-semibold text-navy">
        Total target <span className="font-extrabold">Rs {goal.toLocaleString("en-PK")}</span> · Raised <span className="font-extrabold text-green">Rs {raised.toLocaleString("en-PK")}</span>
      </p>
      <ProjectSlider projects={[...targets, bloodCard]} targets grid={grid} />
    </>
  );
}
