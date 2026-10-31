import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { DonorForm } from "../BloodForms";
import FormPage from "../FormPage";

export const metadata: Metadata = pageMeta({ title: "Register as a blood donor", description: "Join Hope Mission Foundation Pakistan's volunteer blood donor network.", path: "/blood-donation/register" });

export default function RegisterDonor() {
  return (
    <FormPage title="Register as a donor" intro="Join our volunteer donor network so we can call you when a patient near you needs your blood group.">
      <DonorForm />
    </FormPage>
  );
}
