"use client";

import { useActionState } from "react";
import { askFirst } from "@/components/ConfirmPopup";

type State = { error?: string } | undefined;

// Asks first, then runs the delete action. what: "message", "project"… small: for table and list rows.
export default function DeleteButton({ action, what, warning = "This cannot be undone.", small }: { action: () => Promise<State>; what: string; warning?: string; small?: boolean }) {
  const [state, run, pending] = useActionState<State>(action, undefined);
  return (
    <form action={run} className="grid gap-2">
      <button disabled={pending} onClick={(e) => askFirst(e, `Delete this ${what} permanently? ${warning}`, true)} className={`rounded-lg border border-red font-bold text-red hover:bg-red hover:text-white disabled:opacity-60 ${small ? "px-3 py-1.5 text-xs" : "w-full px-4 py-2 text-sm"}`}>
        {pending ? "Deleting…" : small ? "Delete" : `Delete ${what}`}
      </button>
      {state?.error && <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>}
    </form>
  );
}
