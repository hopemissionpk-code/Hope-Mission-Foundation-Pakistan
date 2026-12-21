import { notFound } from "next/navigation";
import { ObjectId } from "mongodb";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/session";
import { DonorForm } from "@/app/(site)/blood-donation/BloodForms";
import { PageHeader } from "../../ui";
import { updateDonor } from "../actions";

export const instant = false;
export const metadata = { title: "Edit donor" };

export default async function EditDonorPage({ params }: PageProps<"/admin/blood-donors/[id]">) {
  await requireAdmin("volunteers.manage");
  const { id } = await params;
  if (!ObjectId.isValid(id)) notFound();
  const r = await (await db()).collection("bloodDonors").findOne({ _id: new ObjectId(id) });
  if (!r) notFound();
  return (
    <div className="grid gap-6">
      <PageHeader title={r.name} intro="Edit this blood donor's details." />
      <section className="rounded-2xl border border-rule bg-white p-5 shadow-sm">
        <DonorForm submit={updateDonor.bind(null, id)} button="Save changes" success="Donor updated." values={{ name: r.name, address: r.address, city: r.city, cnic: r.cnic, age: String(r.age), phone: r.phone, bloodGroup: r.bloodGroup, lastDonated: r.lastDonated?.toISOString().slice(0, 10) ?? "" }} />
      </section>
    </div>
  );
}
