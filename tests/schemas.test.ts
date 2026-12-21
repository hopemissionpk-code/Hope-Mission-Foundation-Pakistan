import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { parseApplication, parseBloodCamp, parseBloodDonor, parseBloodRequest, parseChapterRequest, parseContact, parseDonation } from "../src/lib/schemas/public.ts";
import { cities } from "../src/lib/cities.ts";
import { rules, waNumber } from "../src/lib/form-rules.ts";
import { adminCreateSchema, chapterSchema, decisionSchema, projectSchema } from "../src/lib/schemas/admin.ts";

const errors = (r: { success: boolean; error?: z.ZodError }): Record<string, string[] | undefined> => (r.success ? {} : z.flattenError(r.error!).fieldErrors);

const contact = { name: "Muhammad Ali", email: " Ali@Gmail.com ", phone: "0300-1234567", topic: "Donation", message: "I would like to know more about your work." };
const member = {
  kind: "member", name: "Ayesha Khan", email: "ayesha@x.pk", phone: "03001234567", city: "Lahore", province: "Punjab",
  dateOfBirth: "1995-05-01", profession: "Teacher", education: "MA", skills: "Teaching, writing", department: "Finance Team", chapterPreference: "Lahore", consent: "on",
};
const chapterReq = { name: "Bilal Ahmed", email: "b@x.pk", phone: "+923001234567", city: "Sukkur", province: "Sindh", profession: "Engineer", teamSize: "8", plan: "Ration drives and blood donation camps every month.", consent: "on" };
const donation = { project: "", name: "Ali Raza", whatsapp: "03001234567", amount: "5,000", method: "Easypaisa" };

describe("public form schemas", () => {
  test("contact: valid input is normalised", () => {
    const r = parseContact(contact);
    assert.ok(r.success);
    assert.equal(r.data.email, "ali@gmail.com");
  });

  test("blood donor: CNIC is stored without dashes; age, CNIC and group are checked", () => {
    const donor = { name: "Ali Raza", address: "House 5, Street 2", town: "Model Town", city: "Lahore", cnic: "42101-1234567-1", age: "25", phone: "03001234567", bloodGroup: "O+" };
    const r = parseBloodDonor(donor);
    assert.ok(r.success);
    assert.equal(r.data.cnic, "4210112345671");
    assert.ok(parseBloodDonor({ ...donor, lastDonated: "" }).success, "first-time donors leave the date empty");
    assert.deepEqual(parseBloodDonor({ ...donor, lastDonated: "2026-01-05" }).data?.lastDonated, new Date("2026-01-05"));
    assert.match(errors(parseBloodDonor({ ...donor, lastDonated: "2999-01-01" })).lastDonated![0], /future/);
    assert.match(errors(parseBloodDonor({ ...donor, lastDonated: "junk" })).lastDonated![0], /valid date/);
    const e = errors(parseBloodDonor({ ...donor, cnic: "123", age: "16", bloodGroup: "C+" }));
    assert.ok(e.cnic && e.age && e.bloodGroup);
  });

  test("blood camp and blood request: required fields and limits", () => {
    assert.ok(parseBloodCamp({ name: "Ali Raza", phone: "03001234567", institution: "GC Lahore", city: "Lahore", date: "2999-01-01", donors: "50", note: "Main hall, 9am" }).success);
    const camp = errors(parseBloodCamp({ name: "Ali Raza", phone: "03001234567", institution: "GC Lahore", city: "Lahore", date: "2000-01-01", donors: "3" }));
    assert.ok(camp.date && camp.donors);
    const need = { patientName: "Sara Khan", bloodGroup: "B-", units: "2", hospital: "Mayo Hospital", city: "Lahore", name: "Ali Raza", phone: "03001234567", note: "Ward 3, by tonight" };
    assert.ok(parseBloodRequest(need).success);
    const missing = errors(parseBloodRequest({ ...need, units: "0", hospital: "", note: "" }));
    assert.ok(missing.units && missing.hospital && missing.note);
  });

  test("contact: shows the same messages as the website", () => {
    const e = errors(parseContact({ ...contact, name: "A1", phone: "12345", message: "short" }));
    assert.deepEqual(e.name, ["Use letters only (at least 2), e.g. Muhammad Ali."]);
    assert.deepEqual(e.phone, ["Enter a Pakistani mobile number, e.g. 0300-1234567."]);
    assert.deepEqual(e.message, ["Your message is too short (at least 20 characters)."]);
  });

  test("application: member needs no availability or experience", () => {
    assert.ok(parseApplication(member).success);
  });

  test("application: volunteer must give availability and experience", () => {
    const e = errors(parseApplication({ ...member, kind: "volunteer" }));
    assert.deepEqual(e.availability, ["Enter your availability (at least 3 characters)."]);
    assert.deepEqual(e.experience, ["Enter your experience, or write \"None\"."]);
    assert.ok(parseApplication({ ...member, kind: "volunteer", availability: "Weekends", experience: "None" }).success);
  });

  test("application: missing consent and too young are rejected", () => {
    const { consent: _, ...noConsent } = member;
    assert.deepEqual(errors(parseApplication(noConsent)).consent, ["Please accept the privacy notice."]);
    const young = new Date(); young.setFullYear(young.getFullYear() - 5);
    assert.deepEqual(errors(parseApplication({ ...member, dateOfBirth: young.toISOString().slice(0, 10) })).dateOfBirth, ["You must be at least 12 years old."]);
  });

  test("application: missing optional fields get defaults, not 'Required'", () => {
    const { profession: _, ...rest } = member;
    assert.deepEqual(errors(parseApplication(rest)).profession, ["Enter your profession (at least 2 characters)."]);
  });

  test("chapter request: team size is coerced and bounded", () => {
    const r = parseChapterRequest(chapterReq);
    assert.ok(r.success);
    assert.equal(r.data.teamSize, 8);
    assert.deepEqual(errors(parseChapterRequest({ ...chapterReq, teamSize: "501" })).teamSize, ["Enter 500 or fewer."]);
  });

  test("donation: amount with commas is accepted, reference defaults to empty", async () => {
    const { donationCauses } = await import("../src/lib/content.ts");
    const r = parseDonation({ ...donation, project: donationCauses[0].slug });
    assert.ok(r.success);
    assert.equal(r.data.amount, 5000);
    assert.equal(r.data.reference, "");
  });

  test("donation: WhatsApp accepts international numbers and links to the right wa.me number", () => {
    // Browsers compile the HTML pattern with the "v" flag, the server with "u".
    const html = new RegExp(`^(?:${rules.whatsapp.pattern})$`, "v");
    const ok = (whatsapp: string) => {
      const server = parseDonation({ ...donation, project: "general", whatsapp }).success;
      assert.equal(html.test(whatsapp), server, whatsapp);
      return server;
    };
    for (const [n, wa] of [
      ["0300-1234567", "923001234567"], ["+92 300 1234567", "923001234567"], ["00923001234567", "923001234567"],
      ["+44 7911 123456", "447911123456"], ["00447911123456", "447911123456"], ["+1 (202) 555-0123", "12025550123"], ["+971501234567", "971501234567"],
    ]) {
      assert.ok(ok(n), n);
      assert.equal(waNumber(n), wa);
    }
    for (const n of ["", "12345", "07911123456", "+44 (0)7911 123456", "+9203001234567", "+12345", "+1234567890123456", "+44 7911 abc"]) assert.ok(!ok(n), n);
  });

  test("donation: unknown project, small amount and unknown method are rejected", () => {
    const e = errors(parseDonation({ ...donation, project: "Not a slug!", amount: "50", method: "Bitcoin" }));
    assert.deepEqual(e.project, ["Choose a project to support."]);
    assert.deepEqual(e.amount, ["The smallest amount is PKR 100."]);
    assert.deepEqual(e.method, ["Choose how you sent the money."]);
  });

  test("mongo operator objects are rejected, not passed through", () => {
    assert.equal(parseContact({ ...contact, email: { $ne: "" } } as unknown as Record<string, string>).success, false);
  });
});

describe("admin schemas", () => {
  test("decision only allows the three outcomes", () => {
    assert.ok(decisionSchema.safeParse({ status: "approved", reason: "" }).success);
    assert.equal(decisionSchema.safeParse({ status: "pending", reason: "" }).success, false);
  });

  test("project slug format, summary length and whole rupees", () => {
    const base = { title: "Clean water", slug: "clean-water", summary: "Water taps in Thar.", description: "", location: "", status: "ongoing" };
    assert.ok(projectSchema.safeParse(base).success);
    assert.equal(projectSchema.safeParse({ ...base, slug: "Clean Water" }).success, false);
    assert.equal(projectSchema.safeParse({ ...base, summary: "short" }).success, false);
    assert.equal(projectSchema.safeParse({ ...base, goal: "12.5" }).success, false);
  });

  test("chapter checkboxes become booleans", () => {
    const r = chapterSchema.safeParse({ name: "HM Lahore", city: "Lahore", province: "Punjab", address: "", phone: "", email: "", status: "active", published: "on" });
    assert.ok(r.success);
    assert.equal(r.data.published, true);
    assert.equal(r.data.duplicateException, false);
  });

  test("new admin password needs 12 characters", () => {
    const r = adminCreateSchema.safeParse({ name: "Ali", email: "a@x.pk", role: "admin", password: "short", chapterId: "" });
    assert.equal(r.success, false);
  });
});

describe("city list", () => {
  test("no duplicates; public forms accept only listed cities", () => {
    assert.equal(new Set(cities).size, cities.length);
    assert.ok(parseChapterRequest({ ...chapterReq, city: cities[0] }).success);
    for (const city of ["Atlantis", "lahore", ""]) assert.ok(errors(parseChapterRequest({ ...chapterReq, city })).city);
    assert.ok(errors(parseApplication({ ...member, chapterPreference: "Any" })).chapterPreference);
  });
});
