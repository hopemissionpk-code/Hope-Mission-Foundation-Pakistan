import { MongoClient, type Db } from "mongodb";

// The Express API's own connection. It never creates collections, validators or indexes:
// the database structure is owned by the Next app (src/lib/db.ts).
export async function connect(uri: string): Promise<{ client: MongoClient; db: Db }> {
  const client = await new MongoClient(uri, { ignoreUndefined: true }).connect();
  return { client, db: client.db("hope_mission") };
}

// Indexes the API relies on for correctness (uniqueness, expiry). Read-only check at startup:
// if one is missing the API refuses to start instead of creating it.
export const requiredIndexes: Record<string, Record<string, number>[]> = {
  sessions: [{ tokenHash: 1 }, { expiresAt: 1 }],
  loginAttempts: [{ at: 1 }, { email: 1 }],
  admins: [{ email: 1 }],
  publicSubmissions: [{ at: 1 }, { key: 1 }],
  donations: [{ token: 1 }, { receiptNo: 1 }],
  applications: [{ kind: 1, email: 1 }],
  chapterRequests: [{ status: 1, createdAt: -1 }],
};

// Expiry the API depends on: sessions end at expiresAt, and the login lockout lifts as attempts expire.
export const requiredExpiry: Record<string, number> = { 'sessions {"expiresAt":1}': 0, 'loginAttempts {"at":1}': 15 * 60 };

export async function checkIndexes(db: Db): Promise<string[]> {
  const missing: string[] = [];
  const existing = new Set((await db.listCollections({}, { nameOnly: true }).toArray()).map((c) => c.name));
  for (const [name, wanted] of Object.entries(requiredIndexes)) {
    const indexes = existing.has(name) ? await db.collection(name).indexes() : [];
    for (const key of wanted) {
      const id = `${name} ${JSON.stringify(key)}`;
      const index = indexes.find((i) => JSON.stringify(i.key) === JSON.stringify(key));
      if (!index) missing.push(id);
      else if (id in requiredExpiry && index.expireAfterSeconds !== requiredExpiry[id]) missing.push(`${id} with expireAfterSeconds ${requiredExpiry[id]}`);
    }
  }
  return missing;
}
