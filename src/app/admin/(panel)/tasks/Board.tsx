"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition } from "react";
import { Badge } from "../ui";
import { setTaskStatus } from "./actions";
import { priorityLabels, statusLabels, taskStatuses, type TaskPriority, type TaskStatus } from "./options";

export type BoardTask = { id: string; title: string; status: TaskStatus; priority: TaskPriority; due?: string; overdue: boolean; assignee: string; category?: string; moves: TaskStatus[] };

// Drag a card to another column to change its status. Columns a card can't move to (by the task's
// rules) don't accept it; the server checks again. Without a mouse, the task page has the same control.
export default function Board({ tasks }: { tasks: BoardTask[] }) {
  const [shown, move] = useOptimistic(tasks, (list, { id, status }: { id: string; status: TaskStatus }) => list.map((t) => (t.id === id ? { ...t, status } : t)));
  const [dragging, setDragging] = useState<BoardTask | null>(null);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  const drop = (status: TaskStatus) => {
    const t = dragging;
    setDragging(null);
    if (!t || !t.moves.includes(status)) return;
    setError("");
    startTransition(async () => {
      move({ id: t.id, status });
      const form = new FormData();
      form.set("status", status);
      const r = await setTaskStatus(t.id, undefined, form);
      if (r?.error) setError(`“${t.title}”: ${r.error}`);
    });
  };

  return (
    <div className="grid gap-3">
      {error && <p role="alert" className="rounded-lg bg-red/10 px-4 py-3 text-sm font-semibold text-red">{error}</p>}
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {taskStatuses.map((s) => {
          const items = shown.filter((t) => t.status === s);
          const target = dragging && dragging.status !== s;
          const accepts = Boolean(dragging?.moves.includes(s));
          return (
            <section
              key={s}
              aria-label={statusLabels[s]}
              onDragOver={(e) => { if (accepts) e.preventDefault(); }}
              onDrop={(e) => { e.preventDefault(); drop(s); }}
              className={`grid content-start gap-2 rounded-xl p-3 transition ${target ? (accepts ? "bg-mint ring-2 ring-green" : "bg-rule/40 opacity-50") : "bg-rule/40"}`}
            >
              <h2 className="flex justify-between text-sm font-bold">{statusLabels[s]}<span className="text-muted">{items.length}</span></h2>
              {items.length === 0 && <p className="py-4 text-center text-xs text-muted">No tasks</p>}
              {items.map((t) => (
                <Link
                  key={t.id}
                  href={`/admin/tasks/${t.id}`}
                  draggable={t.moves.length > 0}
                  onDragStart={() => setDragging(t)}
                  onDragEnd={() => setDragging(null)}
                  className={`grid gap-2 rounded-lg border border-rule bg-white p-3 text-sm shadow-sm hover:border-green ${t.moves.length ? "cursor-grab active:cursor-grabbing" : ""}`}
                >
                  <span className="font-bold">{t.title}</span>
                  <span className="flex flex-wrap items-center gap-2 text-xs text-muted">
                    <Badge value={priorityLabels[t.priority].toLowerCase()} />
                    {t.due && <span className={t.overdue ? "font-bold text-red" : ""}>{t.overdue ? "Overdue · " : "Due "}{t.due}</span>}
                  </span>
                  <span className="text-xs text-muted">{t.assignee}{t.category && ` · ${t.category}`}</span>
                </Link>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
