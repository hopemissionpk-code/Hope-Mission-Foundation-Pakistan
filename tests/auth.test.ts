import { test } from "node:test";
import assert from "node:assert/strict";
import { can, roles } from "../src/lib/auth/roles.ts";
import { hashPassword, verifyPassword } from "../src/lib/auth/password.ts";

test("super admin can do everything", () => {
  assert.ok(can("super_admin", "admins.manage"));
  assert.ok(can("super_admin", "settings.finance"));
});

test("only finance officer (and super admin) can verify donations", () => {
  for (const r of roles) assert.equal(can(r, "donations.verify"), r === "super_admin" || r === "finance_officer", r);
});

test("only super admin manages admins; donation details also by finance", () => {
  for (const r of roles) {
    assert.equal(can(r, "admins.manage"), r === "super_admin", r);
    assert.equal(can(r, "settings.finance"), r === "super_admin" || r === "finance_officer", r);
  }
});

test("chapter admins cannot approve chapters or see finance", () => {
  assert.ok(!can("chapter_manager", "chapters.approve"));
  assert.ok(!can("chapter_manager", "donations.view"));
  assert.ok(can("admin", "chapters.approve"));
});

test("content manager is limited to content", () => {
  assert.ok(can("content_manager", "content.manage"));
  assert.ok(!can("content_manager", "donations.view"));
  assert.ok(!can("content_manager", "members.manage"));
});

test("password hash round-trips and rejects wrong passwords", async () => {
  const h = await hashPassword("correct horse battery");
  assert.ok(await verifyPassword("correct horse battery", h));
  assert.ok(!(await verifyPassword("wrong", h)));
  assert.ok(!(await verifyPassword("x", "garbage")));
  assert.notEqual(h, await hashPassword("correct horse battery")); // salted
});

test("csv escapes quotes, commas and formula injection", async () => {
  const { toCsv } = await import("../src/lib/csv.ts");
  assert.equal(toCsv(["a", "b"], [['x,"y"', "=SUM(A1)"], [null, new Date("2026-01-02T05:00:00Z")]]), 'a,b\r\n"x,""y""",\'=SUM(A1)\r\n,2026-01-02\r\n');
});
