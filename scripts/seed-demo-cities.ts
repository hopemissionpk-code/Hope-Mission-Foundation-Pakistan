// Demo data for the city-wise admin pages: chapters with leadership, members, volunteers, chapter
// requests, chapter tasks, blood donors and blood requests in a few cities. Every record has demo: true.
//   npm run seed:demo           add it (re-running first removes the old demo records)
//   npm run seed:demo -- --remove   delete every demo record and nothing else
import { MongoClient, type Db, type ObjectId } from "mongodb";

const collections = ["chapters", "applications", "chapterRequests", "tasks", "bloodDonors", "bloodRequests"];

async function removeDemo(d: Db) {
  for (const c of collections) {
    const r = await d.collection(c).deleteMany({ demo: true });
    if (r.deletedCount) console.log(`removed ${r.deletedCount} demo ${c}`);
  }
}

// [city, province, chapter leadership, members, volunteers, donors]
const cities: [string, string, [string, string][], string[], string[], [string, string][]][] = [
  ["Lahore", "Punjab", [["President", "Ayesha Siddiqui"], ["General Secretary", "Usman Tariq"], ["Finance Head", "Hira Malik"], ["Activities Head", "Bilal Akram"], ["Social Media Head", "Zainab Raza"], ["Women Head", "Maryam Nawaz"]],
    ["Hamza Iqbal", "Fatima Zahra", "Ahmed Raza", "Sana Javed", "Talha Mehmood"], ["Ali Haider", "Noor Fatima", "Saad Khan", "Iqra Aziz"], [["Kashif Ali", "O+"], ["Rabia Noor", "A+"], ["Danish Ahmed", "B+"], ["Mehwish Hayat", "AB-"]]],
  ["Karachi", "Sindh", [["President", "Faisal Qureshi"], ["General Secretary", "Sadia Imam"], ["Finance Head", "Imran Shah"], ["Activities Head", "Kamran Akmal"]],
    ["Zara Sheikh", "Owais Ahmed", "Nida Yasir"], ["Junaid Jamshed", "Ayesha Omer", "Waqar Zaka"], [["Shahid Afridi", "O-"], ["Sobia Khan", "B+"], ["Adnan Siddiqui", "A-"]]],
  ["Islamabad", "Islamabad Capital Territory", [["President", "Asad Umar"], ["General Secretary", "Mahnoor Baloch"], ["Women Head", "Saba Qamar"]],
    ["Hassan Ali", "Komal Aziz"], ["Areeba Habib", "Ushna Shah", "Fahad Mustafa"], [["Shan Masood", "AB+"], ["Hania Amir", "O+"]]],
  ["Faisalabad", "Punjab", [["President", "Nadeem Afzal"], ["Finance Head", "Rizwan Ahmed"]],
    ["Tahir Mehmood", "Shazia Parveen"], ["Waseem Akram"], [["Babar Azam", "B-"]]],
];
// Cities with only chapter requests so far.
const requestsOnly: [string, string, string, string][] = [
  ["Multan", "Punjab", "Shoaib Malik", "pending"],
  ["Peshawar", "Khyber Pakhtunkhwa", "Younis Khan", "under_review"],
  ["Quetta", "Balochistan", "Gul Khan", "pending"],
];

const client = await new MongoClient(process.env.DATABASE_URL!).connect();
const d = client.db("hope_mission");
await removeDemo(d);

if (!process.argv.includes("--remove")) {
  const admin = await d.collection("admins").findOne({ role: "super_admin" });
  if (!admin) throw new Error("Create the super admin first (npm run admin:create).");
  const now = Date.now();
  const at = (daysAgo: number) => new Date(now - daysAgo * 864e5);
  const phone = (i: number) => `0300-${String(1000000 + i * 7919).slice(-7)}`;
  let i = 0;
  const demo = { demo: true };

  for (const [city, province, leadership, members, volunteers, donors] of cities) {
    let chapterId: ObjectId | undefined;
    // A real chapter in this city wins: its people get linked to it and no demo chapter is made.
    const real = await d.collection("chapters").findOne({ city: { $regex: `^${city}$`, $options: "i" } });
    if (real) chapterId = real._id;
    else {
      chapterId = (await d.collection("chapters").insertOne({
        ...demo, name: `Hope Mission ${city}`, city, province, address: `Main Boulevard, ${city}`, phone: phone(++i), email: `${city.toLowerCase()}@hopemission.pk`,
        status: "active", published: false, cityLock: city.toLowerCase(), establishedAt: at(120),
        leadership: leadership.map(([position, name]) => ({ position, name, phone: phone(++i) })), updatedAt: at(3), createdAt: at(120),
      })).insertedId;
      // The request this chapter grew from.
      await d.collection("chapterRequests").insertOne({ ...demo, name: leadership[0][1], email: `req.${city.toLowerCase()}@demo.pk`, phone: phone(++i), city, province, profession: "Teacher", teamSize: leadership.length + 3, plan: `Ration drives, blood camps and plantation in ${city}.`, status: "approved", consentAt: at(130), createdAt: at(130) });
    }
    const person = (kind: "member" | "volunteer", name: string, n: number) => ({
      ...demo, kind, name, email: `${name.toLowerCase().replace(/\s+/g, ".")}.${kind}@demo.pk`, phone: phone(++i), city, province,
      department: kind === "member" ? "Finance Team" : ["Activities Department", "Social Media Team", "Finance Team"][n % 3],
      profession: ["Student", "Teacher", "Engineer", "Doctor", "Shopkeeper"][n % 5], education: "Graduate", skills: "Event support, outreach",
      ...(kind === "volunteer" && { availability: n % 2 ? "Weekends" : "Evenings", experience: "Helped at ration drives" }),
      // Most are approved and active; the last one is still waiting for a decision.
      ...(n === 0 ? { status: "pending", active: false } : { status: "approved", active: true, activeSince: at(60 - n), chapterId, ...(kind === "member" && { memberId: `DEMO-${city.slice(0, 3).toUpperCase()}-${n}` }) }),
      consentAt: at(90 - n * 5), createdAt: at(90 - n * 5),
    });
    await d.collection("applications").insertMany([...members.map((m, n) => person("member", m, n)), ...volunteers.map((v, n) => person("volunteer", v, n))]);
    await d.collection("tasks").insertMany([
      { title: `Monthly ration drive, ${city}`, status: "in_progress", priority: "high", dueAt: at(-10) },
      { title: `Blood camp at a ${city} college`, status: "todo", priority: "medium", dueAt: at(-20) },
      { title: `Plantation day report, ${city}`, status: "done", priority: "low", dueAt: at(5) },
    ].map((t, n) => ({ ...demo, ...t, public: false, category: "Chapter work", creatorId: admin._id, chapterId, createdAt: at(30 - n), updatedAt: at(2 + n) })));
    await d.collection("bloodDonors").insertMany(donors.map(([name, bloodGroup], n) => ({
      ...demo, name, bloodGroup, city, town: ["Model Town", "Gulberg", "Saddar", "Cantt"][n % 4], address: `House ${10 + n}, Street ${n + 2}, ${city}`,
      cnic: `9${String(now + i).slice(-11)}${n}`.slice(0, 13), age: 22 + n * 4, phone: phone(++i), createdAt: at(40 - n),
    })));
    await d.collection("bloodRequests").insertMany([
      { type: "patient", patientName: "Thalassemia patient", bloodGroup: donors[0][1], units: 2, hospital: `${city} General Hospital`, status: "new" },
      { type: "camp", institution: `Government College ${city}`, date: at(-15), donors: 60, status: "handled" },
    ].map((r, n) => ({ ...demo, ...r, name: "Demo Contact", phone: phone(++i), city, note: "Demo request", createdAt: at(5 + n) })));
    console.log(`seeded ${city}`);
  }
  await d.collection("chapterRequests").insertMany(requestsOnly.map(([city, province, name, status], n) => ({
    ...demo, name, email: `req.${city.toLowerCase()}@demo.pk`, phone: phone(++i), city, province, profession: "Shopkeeper", teamSize: 6 + n,
    plan: `Start welfare work and blood donation drives in ${city}.`, status, consentAt: at(4 + n), createdAt: at(4 + n),
  })));
  console.log(`seeded requests for ${requestsOnly.map((r) => r[0]).join(", ")}`);
}
await client.close();
