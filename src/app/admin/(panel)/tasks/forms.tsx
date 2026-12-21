"use client";

import { priorityLabels, statusLabels, type TaskStatus } from "./options";
import { PhotoField } from "../PhotoField";
import { Field, inputClass } from "../ui";
import { commentTask, setTaskStatus, type ActionState } from "./actions";
import { useKeptForm } from "../useKeptForm";
import { useRouter } from "next/navigation";
import SuccessPopup from "@/components/SuccessPopup";

export type TaskValues = Partial<Record<"title" | "description" | "status" | "priority" | "assigneeId" | "dueDate" | "category" | "goal" | "raised" | "photo" | "version", string>> & { public?: boolean };
type Admins = { id: string; name: string }[];

function Result({ state }: { state: ActionState }) {
  if (state?.error) return <p role="alert" className="text-sm font-semibold text-red">{state.error}</p>;
  if (state?.ok) return <p role="status" className="text-sm font-semibold text-green">{state.ok}</p>;
  return null;
}

export function TaskForm({ action, values = {}, admins, submitLabel }: { action: (s: ActionState, f: FormData) => Promise<ActionState>; values?: TaskValues; admins: Admins; submitLabel: string }) {
  const { state, pending, form } = useKeptForm(action);
  const v = values;
  return (
    <form {...form} className="grid gap-4 rounded-2xl border border-rule bg-white shadow-sm p-5 sm:grid-cols-2">
      {v.version && <input type="hidden" name="version" value={v.version} />}
      <Field label="Title" wide><input name="title" required minLength={3} maxLength={140} defaultValue={v.title} className={inputClass} /></Field>
      <Field label="Description" wide><textarea name="description" rows={4} maxLength={5000} defaultValue={v.description} className={inputClass} /></Field>
      <Field label="Status">
        <select name="status" defaultValue={v.status ?? "todo"} className={inputClass}>
          {Object.entries(statusLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </Field>
      <Field label="Priority">
        <select name="priority" defaultValue={v.priority ?? "medium"} className={inputClass}>
          {Object.entries(priorityLabels).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </Field>
      <Field label="Assignee">
        <select name="assigneeId" defaultValue={v.assigneeId ?? ""} className={inputClass}>
          <option value="">Unassigned</option>
          {admins.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
      </Field>
      <Field label="Due date"><input name="dueDate" type="date" defaultValue={v.dueDate} className={inputClass} /></Field>
      <Field label="Project or category" wide hint="Optional, e.g. Ramadan iftar or Finance"><input name="category" maxLength={60} defaultValue={v.category} className={inputClass} /></Field>
      <Field label="Fundraising goal (PKR)" hint="Optional"><input name="goal" type="number" min={0} step={1} defaultValue={v.goal} className={inputClass} /></Field>
      <Field label="Raised so far (PKR)" hint="Add new funds here as they arrive"><input name="raised" type="number" min={0} step={1} defaultValue={v.raised} className={inputClass} /></Field>
      <PhotoField current={v.photo} label="Card photo" hint="Shown on the home page card. JPG, PNG or WebP." />
      <label className="flex items-center gap-2 text-sm font-semibold text-navy sm:col-span-2"><input type="checkbox" name="public" defaultChecked={v.public ?? true} className="h-4 w-4 accent-green" /> Show as a card on the home page</label>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button disabled={pending} className="rounded-xl bg-green px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Saving…" : submitLabel}</button>
        <Result state={state} />
      </div>
    </form>
  );
}

// Status-only change: what an assignee can do. Done is offered only to those allowed to set it.
export function StatusForm({ id, status, allowDone }: { id: string; status: TaskStatus; allowDone: boolean }) {
  const { state, pending, form } = useKeptForm(setTaskStatus.bind(null, id));
  const options = Object.entries(statusLabels).filter(([k]) => allowDone || (k !== "done" && status !== "done") || k === status);
  return (
    <form {...form} className="grid gap-3 rounded-2xl border border-rule bg-white shadow-sm p-5">
      <Field label="Move to">
        <select name="status" defaultValue={status} disabled={!allowDone && status === "done"} className={inputClass}>
          {options.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </Field>
      <button disabled={pending || (!allowDone && status === "done")} className="rounded-lg bg-navy px-4 py-2 text-sm font-bold text-white disabled:opacity-60">{pending ? "Saving…" : "Update status"}</button>
      <Result state={state} />
    </form>
  );
}

export function CommentForm({ id }: { id: string }) {
  const { state, pending, form } = useKeptForm(commentTask.bind(null, id), { resetOnOk: true });
  return (
    <form {...form} className="grid gap-2">
      <label className="sr-only" htmlFor="comment">Comment</label>
      <textarea id="comment" name="text" required maxLength={2000} rows={3} placeholder="Add a comment" className={inputClass} />
      <div className="flex items-center gap-3">
        <button disabled={pending} className="rounded-xl bg-green px-4 py-2 text-sm font-bold text-white shadow-md shadow-green/20 transition hover:bg-green-dark disabled:opacity-60">{pending ? "Posting…" : "Post comment"}</button>
        <Result state={state} />
      </div>
    </form>
  );
}

// After a public task is created: "it is live" pop-up; closing drops ?live so a refresh doesn't repeat it.
export function LivePopup({ title }: { title: string }) {
  const router = useRouter();
  return (
    <SuccessPopup title="Done!" onClose={() => router.replace("/admin/tasks", { scroll: false })}>
      <strong className="text-navy">{title}</strong> is now live on the website as an ongoing project.
    </SuccessPopup>
  );
}
