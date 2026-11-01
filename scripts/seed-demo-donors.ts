// Demo blood donors: two per blood group, names end in "(Demo)" and every record has demoDonor: true.
//   npm run seed:donors              add them (re-running first removes the old ones)
//   npm run seed:donors -- --remove  delete them and nothing else
import { MongoClient } from "mongodb";

const donors: [string, string, string][] = [
  ["Kashif Ali", "A+", "Lahore"], ["Rabia Noor", "A+", "Multan"],
  ["Danish Ahmed", "A-", "Karachi"], ["Sobia Khan", "A-", "Mailsi"],
  ["Hamza Iqbal", "B+", "Islamabad"], ["Fatima Zahra", "B+", "Vehari"],
  ["Usman Tariq", "B-", "Lahore"], ["Hira Malik", "B-", "Faisalabad"],
  ["Bilal Akram", "AB+", "Multan"], ["Zainab Raza", "AB+", "Karachi"],
  ["Saad Khan", "AB-", "Peshawar"], ["Iqra Aziz", "AB-", "Lahore"],
  ["Ahmed Raza", "O+", "Mailsi"], ["Sana Javed", "O+", "Rawalpindi"],
  ["Talha Mehmood", "O-", "Islamabad"], ["Noor Fatima", "O-", "Multan"],
];

const client = await new MongoClient(process.env.DATABASE_URL!).connect();
const col = client.db("hope_mission").collection("bloodDonors");
console.log(`removed ${(await col.deleteMany({ demoDonor: true })).deletedCount} demo donors`);
if (!process.argv.includes("--remove")) {
  const now = new Date();
  const r = await col.insertMany(donors.map(([name, bloodGroup, city], i) => ({
    demoDonor: true, name: `${name} (Demo)`, bloodGroup, city, address: `Demo address, ${city}`,
    cnic: `90000000000${String(i).padStart(2, "0")}`, age: 22 + (i % 10) * 3, phone: `0300000${String(i).padStart(4, "0")}`, createdAt: now,
  })));
  console.log(`added ${r.insertedCount} demo donors`);
}
await client.close();
