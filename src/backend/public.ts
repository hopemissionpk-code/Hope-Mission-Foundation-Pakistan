import express, { type Request, type Response } from "express";
import type { Db } from "mongodb";
import * as submissions from "../lib/submissions.ts";
import type { SubmitResult } from "../lib/submissions.ts";

type Submit = (db: Db, values: Record<string, string>, ip: string) => Promise<SubmitResult>;

// Same logic as the website's server actions (src/lib/submissions.ts); JSON in, the form's state shape out.
export function publicRoutes(db: Db, ipOf: (req: Request) => string) {
  const r = express.Router();

  const handle = (submit: Submit) => async (req: Request, res: Response) => {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : {};
    // Bots get a fake success and nothing is stored.
    if (submissions.isBot(body.website)) return res.status(200).json({ ok: true });
    const result = await submit(db, submissions.formValues(Object.entries(body)), ipOf(req));
    if (result.ok) return res.status(201).json(result);
    const { status, ...rest } = result;
    res.status(status).json(rest);
  };

  r.post("/contact", handle(submissions.submitContact));
  r.post("/applications", handle(submissions.submitApplication));
  r.post("/chapter-requests", handle(submissions.submitChapterRequest));
  r.post("/donations", handle(submissions.submitDonation));
  r.post("/blood-donors", handle(submissions.submitBloodDonor));
  r.post("/blood-camps", handle(submissions.submitBloodCamp));
  r.post("/blood-requests", handle(submissions.submitBloodRequest));

  r.get("/donations/receipt/:token", async (req, res) => {
    const { token } = req.params;
    if (!submissions.isReceiptToken(token)) return res.status(404).json({ error: "Receipt not found." });
    const receipt = await db.collection("donations").findOne({ token }, { projection: submissions.receiptFields });
    if (!receipt) return res.status(404).json({ error: "Receipt not found." });
    // The link itself is the secret; never cache it anywhere shared.
    res.set("Cache-Control", "private, no-store").json(receipt);
  });

  return r;
}
