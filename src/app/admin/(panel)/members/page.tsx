import { ApplicationsList } from "../applications/views";

export const instant = false;
export const metadata = { title: "Membership" };

export default function Page({ searchParams }: PageProps<"/admin/members">) {
  return <ApplicationsList kind="member" searchParams={searchParams} />;
}
