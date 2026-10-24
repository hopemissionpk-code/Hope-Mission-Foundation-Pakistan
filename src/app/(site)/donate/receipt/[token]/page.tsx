import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { org } from "@/lib/content";
import { waNumber } from "@/lib/form-rules";
import { useApi } from "@/lib/api-flags";
import { receiptFields } from "@/lib/submissions";
import PrintButton from "./PrintButton";

// Each receipt is read from the database per request.
export const instant = false;
export const metadata: Metadata = { title: "Donation receipt", robots: { index: false } };

type Donation = { receiptNo: string; projectTitle: string; name: string; whatsapp: string; amount: number; method: string; reference?: string; status: "pending" | "verified" | "rejected"; createdAt: Date; verifiedAt?: Date };

const statusCopy = {
  pending: { label: "Awaiting confirmation", tone: "bg-lime/30 text-navy", note: "Our finance team will match this donation with the payment and mark the receipt as confirmed. Keep this page link to check its status." },
  verified: { label: "Payment confirmed", tone: "bg-green text-white", note: "Our finance team has received this payment. JazakAllah for your support." },
  rejected: { label: "Payment not found", tone: "bg-red/10 text-red", note: `We could not match this donation with a payment. Please contact us on ${org.phone} with your transaction details.` },
};

async function loadReceipt(token: string): Promise<Donation | null> {
  if (!(useApi.receipt && process.env.API_URL)) return (await db()).collection<Donation>("donations").findOne({ token }, { projection: receiptFields });
  const res = await fetch(`${process.env.API_URL}/api/v1/donations/receipt/${token}`, { cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Receipt API returned ${res.status}`);
  const r = await res.json();
  return { ...r, createdAt: new Date(r.createdAt), verifiedAt: r.verifiedAt ? new Date(r.verifiedAt) : undefined };
}

const pkr = (n: number) => `PKR ${n.toLocaleString("en-PK")}`;
const karachi = (d: Date) => d.toLocaleString("en-PK", { timeZone: "Asia/Karachi", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });

export default async function Receipt({ params }: PageProps<"/donate/receipt/[token]">) {
  const { token } = await params;
  // Tokens are 16 random bytes in base64url; anything else cannot be a receipt.
  if (!/^[\w-]{22}$/.test(token)) notFound();
  const [r, h] = await Promise.all([loadReceipt(token), headers()]);
  if (!r) notFound();
  const status = statusCopy[r.status];
  const link = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}/donate/receipt/${token}`;
  const shareText = `My Hope Mission donation receipt ${r.receiptNo}: ${pkr(r.amount)} for ${r.projectTitle}. ${link}`;
  const proofText = `Assalam o Alaikum. I donated ${pkr(r.amount)} for ${r.projectTitle} via ${r.method}. Receipt ${r.receiptNo}. Sending my payment screenshot.`;
  const rows: [string, string | undefined][] = [
    ["Donor name", r.name],
    ["WhatsApp", r.whatsapp],
    ["Project", r.projectTitle],
    ["Sent via", r.method],
    ["Transaction ID", r.reference],
    ["Date", karachi(r.createdAt)],
    ["Confirmed on", r.verifiedAt && karachi(r.verifiedAt)],
  ];

  return (
    <section className="bg-paper py-12 md:py-20 print:bg-white print:py-0">
      <div className="wrap max-w-3xl">
        <p className="print:hidden text-sm font-semibold text-green">
          <Link href="/donate" className="hover:underline">← Donate again</Link>
        </p>

        <article className="mt-6 overflow-hidden rounded-3xl border border-rule bg-white shadow-xl shadow-navy/5 print:mt-0 print:rounded-none print:border-0 print:shadow-none">
          <header className="flex flex-wrap items-center justify-between gap-6 bg-green-dark p-8 text-white md:p-10 print:bg-white print:text-navy print:border-b-2 print:border-green">
            <div className="flex items-center gap-4">
              <Image src="/logo.png" alt="" width={64} height={64} className="rounded-full bg-white" />
              <div className="leading-tight">
                <p className="text-lg font-extrabold">{org.name}</p>
                <p className="mt-1 text-sm opacity-75">{org.phone} · {org.email}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-lime print:text-green">Donation receipt</p>
              <p className="mt-1 font-mono text-xl font-bold">{r.receiptNo}</p>
            </div>
          </header>

          <div className="p-8 md:p-10">
            <div className="flex flex-wrap items-end justify-between gap-6 border-b border-dashed border-rule pb-8">
              <div>
                <p className="text-sm font-semibold text-muted">Amount donated</p>
                <p className="mt-1 text-4xl font-extrabold tabular-nums text-green md:text-5xl">{pkr(r.amount)}</p>
              </div>
              <span className={`rounded-full px-4 py-1.5 text-sm font-bold ${status.tone}`}>{status.label}</span>
            </div>

            <dl className="grid gap-x-8 gap-y-4 py-8 sm:grid-cols-[10rem_1fr]">
              {rows.filter(([, value]) => value).map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="text-sm font-semibold text-muted">{label}</dt>
                  <dd className="font-bold">{value}</dd>
                </div>
              ))}
            </dl>

            <p className="rounded-2xl bg-mint p-5 text-sm leading-relaxed text-ink">{status.note}</p>
            <p className="mt-8 text-center text-sm italic text-muted">
              &ldquo;The best of people are those who are most beneficial to others.&rdquo; Thank you for standing with us.
            </p>
          </div>
        </article>

        <div className="print:hidden mt-8 flex flex-wrap gap-3">
          <PrintButton />
          <a href={`https://wa.me/${waNumber(r.whatsapp)}?text=${encodeURIComponent(shareText)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-full bg-green px-6 py-3 text-sm font-bold text-white transition hover:bg-green-dark">
            Save to my WhatsApp
          </a>
          {r.status === "pending" && (
            <a href={`https://wa.me/${waNumber(org.phone)}?text=${encodeURIComponent(proofText)}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-full border-2 border-navy px-6 py-3 text-sm font-bold text-navy transition hover:bg-navy hover:text-white">
              Send payment proof to our team
            </a>
          )}
        </div>
        <p className="print:hidden mt-4 text-sm text-muted">Bookmark this page: the receipt updates here once your payment is confirmed.</p>
      </div>
    </section>
  );
}
