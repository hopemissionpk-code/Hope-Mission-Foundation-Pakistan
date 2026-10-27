// One-off: adds the November 2026 fundraising targets as public planner tasks. Usage:
//   node --env-file=.env scripts/seed-november-targets.ts
import { MongoClient } from "mongodb";

const targets = [
  { title: "Marriage Assistance", description: "Essential household items for the daughters' marriages of 2 deserving families.", goal: 50000, photo: "/impact/team-gifts.jpeg" },
  { title: "Hope for Palestine", description: "Ration packs for vulnerable Palestinian families facing food insecurity.", goal: 120000, photo: "/impact/palestine-food.jpg" },
  { title: "Educational Support", description: "The educational fee of 1 deserving student, so they can continue their studies.", goal: 20000, photo: "/impact/school-students.jpeg" },
  { title: "Medical Assistance", description: "Essential medicines for 1 deserving patient who cannot afford them.", goal: 5000, photo: "/impact/helping-mother.jpeg" },
  { title: "Monthly Food Support", description: "Ration packs for 5 deserving families to meet their essential food needs.", goal: 50000, photo: "/impact/ration-delivery.jpeg" },
];

const client = await new MongoClient(process.env.DATABASE_URL!).connect();
const d = client.db("hope_mission");
const admin = await d.collection("admins").findOne({ email: "ibrahimbajwa1065@gmail.com" });
if (!admin) throw new Error("Super admin not found");
const now = new Date();
for (const [i, t] of targets.entries()) {
  // Re-running is safe: an existing target with the same title is left alone.
  if (await d.collection("tasks").findOne({ title: t.title, category: "November 2026 targets" })) continue;
  const at = new Date(now.getTime() + i);
  await d.collection("tasks").insertOne({ ...t, raised: 0, public: true, status: "in_progress", priority: "high", category: "November 2026 targets", dueAt: new Date("2026-11-30T23:59:59+05:00"), creatorId: admin._id, createdAt: at, updatedAt: at });
}
console.log("Seeded", targets.length, "targets");
await client.close();
