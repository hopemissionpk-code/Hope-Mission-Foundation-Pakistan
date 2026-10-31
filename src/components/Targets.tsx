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

// Blood donation runs all year, so it is always listed with the month's targets.
// Raised = verified donations made to it; the donations page refreshes the "targets" tag on every verify.
const blood = projects.find((p) => p.slug === "blood-donation")!;
export async function cachedBloodCard() {
  "use cache";
  cacheTag("targets");
  const [sum] = await (await db()).collection("donations")
    .aggregate<{ raised: number }>([{ $match: { projectSlug: blood.slug, status: "verified" } }, { $group: { _id: null, raised: { $sum: "$amount" } } }]).toArray();
  return { slug: blood.slug, title: blood.title, text: blood.text, photo: blood.photo, goal: blood.goal, raised: sum?.raised ?? 0 };
}

export default async function Targets({ grid }: { grid?: boolean }) {
  const [targets, bloodCard] = await Promise.all([cachedTargets(), cachedBloodCard()]);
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
