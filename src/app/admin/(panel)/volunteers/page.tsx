import { ApplicationsList } from "../applications/views";

export const instant = false;
export const metadata = { title: "Volunteers" };

export default function Page({ searchParams }: PageProps<"/admin/volunteers">) {
  return <ApplicationsList kind="volunteer" searchParams={searchParams} />;
}
