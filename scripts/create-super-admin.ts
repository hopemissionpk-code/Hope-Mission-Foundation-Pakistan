// Creates the first Super Admin. Usage:
//   npm run admin:create -- "you@example.com" "Your Name"
// The password is typed at a hidden prompt, never passed on the command line.
import { MongoClient } from "mongodb";
import { hashPassword } from "../src/lib/auth/password.ts";

const [email, name] = process.argv.slice(2);
if (!email?.includes("@") || !name) {
  console.error('Usage: npm run admin:create -- "email" "Full Name"');
  process.exit(1);
}

function askHidden(question: string): Promise<string> {
  return new Promise((resolve) => {
    process.stdout.write(question);
    process.stdin.setRawMode(true);
    process.stdin.resume();
    let value = "";
    process.stdin.on("data", (buf) => {
      for (const ch of buf.toString()) {
        if (ch === "\r" || ch === "\n") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          return resolve(value);
        }
        if (ch === "\u0003") process.exit(130);
        value = ch === "\u007f" ? value.slice(0, -1) : value + ch;
      }
    });
  });
}

const password = await askHidden("Password (min 12 chars): ");
if (password.length < 12) {
  console.error("Password too short.");
  process.exit(1);
}

const client = await new MongoClient(process.env.DATABASE_URL!).connect();
try {
  const admins = client.db("hope_mission").collection("admins");
  await admins.createIndex({ email: 1 }, { unique: true });
  await admins.insertOne({ email: email.trim().toLowerCase(), name, role: "super_admin", active: true, passwordHash: await hashPassword(password), createdAt: new Date() });
  console.log(`Super Admin ${email} created. Sign in at /admin/login`);
} catch (e) {
  console.error((e as { code?: number }).code === 11000 ? "That email already exists." : e);
  process.exitCode = 1;
} finally {
  await client.close();
}
