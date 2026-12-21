import { cacheTag } from "next/cache";
import ProjectSlider from "@/components/ProjectSlider";
import { publicTargets } from "@/lib/admin/tasks";
import { db } from "@/lib/db";
import { cachedProjects } from "@/lib/projects";

// Ongoing projects from the admin task planner, which refreshes the "targets" tag on every save.
// grid: the full page layout; otherwise the home page slider, which falls back to all published projects.
export async function cachedTargets() {
  "use cache";
  cacheTag("targets");
  return publicTargets(await db());
}

// Blood donation runs all year, so it is listed with the month's targets while its project is published.
// Raised = verified donations made to it; the donations page refreshes the "targets" tag on every verify.
export async function cachedBloodCard() {
  "use cache";
  cacheTag("targets", "projects");
  const blood = (await cachedProjects()).find((p) => p.slug === "blood-donation");
  if (!blood) return null;
  const [sum] = await (await db()).collection("donations")
    .aggregate<{ raised: number }>([{ $match: { projectSlug: blood.slug, status: "verified" } }, { $group: { _id: null, raised: { $sum: "$amount" } } }]).toArray();
  return { slug: blood.slug, title: blood.title, text: blood.text, photo: blood.photo, goal: blood.goal, raised: sum?.raised ?? 0 };
}

export default async function Targets({ grid }: { grid?: boolean }) {
  const [targets, bloodCard, projects] = await Promise.all([cachedTargets(), cachedBloodCard(), cachedProjects()]);
  const blood = bloodCard ? [bloodCard] : [];
  if (!targets.length) return <ProjectSlider projects={grid ? blood : projects} grid={grid} />;
  const goal = targets.reduce((s, t) => s + t.goal, 0);
  const raised = targets.reduce((s, t) => s + t.raised, 0);
  return (
    <>
      <p className="mb-6 text-navy">
        Total target <span className="font-extrabold">Rs {goal.toLocaleString("en-PK")}</span> · Raised <span className="font-extrabold text-green">Rs {raised.toLocaleString("en-PK")}</span>
      </p>
      <ProjectSlider projects={[...targets, ...blood]} targets grid={grid} />
    </>
  );
}
