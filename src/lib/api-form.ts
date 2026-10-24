import type { PublicFormState } from "@/app/(site)/actions";

// A useActionState action that posts the form to the Express API and returns the same state the
// server action would, so the form components don't change. A donation success opens its receipt.
export const postForm = (url: string) => async (_prev: PublicFormState, form: FormData): Promise<PublicFormState> => {
  const body = Object.fromEntries([...form].filter(([, v]) => typeof v === "string"));
  const values = Object.fromEntries(Object.entries(body).filter(([k]) => k !== "website")) as Record<string, string>;
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full load of the receipt page
    if (data.ok && data.token) window.location.assign(`/donate/receipt/${data.token}`);
    return data.ok ? { ok: true } : { error: data.error ?? "Something went wrong. Please try again.", fieldErrors: data.fieldErrors, values: data.values ?? values };
  } catch {
    return { error: "Could not send. Check your connection and try again.", values };
  }
};
