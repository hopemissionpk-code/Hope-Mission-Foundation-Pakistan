// Every database test goes through here: an in-memory MongoDB started for the test run.
// It never reads DATABASE_URL, so tests cannot reach the live database.
import { randomBytes } from "node:crypto";
import { MongoMemoryServer } from "mongodb-memory-server";

// Session JWTs need a signing secret; tests get a fresh random one, never the real .env value.
process.env.JWT_SECRET ??= randomBytes(48).toString("base64url");
process.env.MFA_ENCRYPTION_KEY ??= randomBytes(32).toString("base64");
import { MongoClient, type Db } from "mongodb";
import { requiredExpiry, requiredIndexes } from "../src/backend/db.ts";

export async function testDb(name: string): Promise<{ client: MongoClient; db: Db; uri: string; stop: () => Promise<void> }> {
  const server = await MongoMemoryServer.create();
  const uri = server.getUri();
  if (!/^mongodb:\/\/(127\.0\.0\.1|localhost):\d+\/?$/.test(uri)) throw new Error(`Refusing non-local test database: ${uri}`);
  const client = await MongoClient.connect(uri, { ignoreUndefined: true });
  return {
    client,
    db: client.db(name),
    uri,
    stop: async () => {
      await client.close();
      await server.stop();
    },
  };
}

// The indexes the API checks for at startup, with the expiry the real database uses.
export async function createRequiredIndexes(db: Db) {
  for (const [name, keys] of Object.entries(requiredIndexes)) {
    for (const key of keys) {
      const ttl = requiredExpiry[`${name} ${JSON.stringify(key)}`];
      await db.collection(name).createIndex(key, ttl === undefined ? {} : { expireAfterSeconds: ttl });
    }
  }
}
