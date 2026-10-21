import { ApplicationDetail } from "../../applications/views";

export const instant = false;
export const metadata = { title: "Membership" };

export default function Page({ params }: PageProps<"/admin/members/[id]">) {
  return <ApplicationDetail kind="member" params={params} />;
}
