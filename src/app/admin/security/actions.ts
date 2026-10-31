"use server";

import QRCode from "qrcode";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { confirmEnrollment, disableMfa, startEnrollment } from "@/lib/auth/mfa";

export type SetupState = { error?: string; qr?: string; secret?: string; recoveryCodes?: string[]; ok?: string } | undefined;

const str = (v: FormDataEntryValue | null) => (typeof v === "string" ? v.slice(0, 200) : "");

export async function beginSetup(): Promise<SetupState> {
  const me = await requireAdmin("dashboard.view", { mfaSetup: true });
  const r = await startEnrollment(await db(), me);
  if ("error" in r) return r;
  return { qr: await QRCode.toDataURL(r.uri, { margin: 1, width: 220 }), secret: r.secret };
}

export async function finishSetup(prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireAdmin("dashboard.view", { mfaSetup: true });
  const r = await confirmEnrollment(await db(), me, str(form.get("code")));
  return "error" in r ? { ...prev, error: r.error } : { recoveryCodes: r.recoveryCodes };
}

export async function turnOff(_prev: SetupState, form: FormData): Promise<SetupState> {
  const me = await requireAdmin("dashboard.view", { mfaSetup: true });
  return disableMfa(await db(), me, str(form.get("password")), str(form.get("code")));
}
