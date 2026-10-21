import { ApplicationDetail } from "../../applications/views";

export const instant = false;
export const metadata = { title: "Volunteers" };

export default function Page({ params }: PageProps<"/admin/volunteers/[id]">) {
  return <ApplicationDetail kind="volunteer" params={params} />;
}
