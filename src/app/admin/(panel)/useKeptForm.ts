"use client";

import { startTransition, useActionState, useEffect, useRef, type FormEvent } from "react";
import { toast } from "./Toaster";

type State = { error?: string; ok?: string; field?: string } | undefined;

// useActionState for admin forms, without React's automatic reset after `<form action>`: a failed save
// keeps everything typed. The field the server names (state.field) is marked aria-invalid and focused;
// typing in it clears the mark. resetOnOk: empty the form after a successful save (e.g. a new comment).
export function useKeptForm<S extends State>(action: (state: S, form: FormData) => Promise<S>, { resetOnOk = false } = {}) {
  const [state, run, pending] = useActionState<S, FormData>(action as (state: Awaited<S>, form: FormData) => Promise<S>, undefined as Awaited<S>);
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.ok) toast(true, "Your request has been processed.");
    else if (state?.error) toast(false, state.error);
  }, [state]);

  useEffect(() => {
    const form = ref.current;
    if (!form) return;
    if (resetOnOk && state?.ok) form.reset();
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    const el = state?.field ? form.elements.namedItem(state.field) : null;
    if (el instanceof HTMLElement) {
      el.setAttribute("aria-invalid", "true");
      el.focus();
    }
  }, [state, resetOnOk]);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // The submitter carries the clicked button's name/value (e.g. approve or reject).
    const data = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter);
    startTransition(() => run(data));
  };
  const onInput = (e: FormEvent<HTMLFormElement>) => (e.target as Element).removeAttribute("aria-invalid");

  return { state, pending, form: { ref, onSubmit, onInput } };
}
