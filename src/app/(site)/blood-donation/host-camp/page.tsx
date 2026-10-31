import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";
import { CampForm } from "../BloodForms";
import FormPage from "../FormPage";

export const metadata: Metadata = pageMeta({ title: "Host a blood camp", description: "Bring a Hope Mission blood donation camp to your school, college, university or office.", path: "/blood-donation/host-camp" });

export default function HostCamp() {
  return (
    <FormPage title="Host a blood camp" intro="Bring a blood donation camp to your school, college, university or office. We arrange the team and screening.">
      <CampForm />
    </FormPage>
  );
}
