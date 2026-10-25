// Plain data, safe for client components and plain Node (schemas, tests).
export const taskStatuses = ["todo", "in_progress", "in_review", "done"] as const;
export const taskPriorities = ["low", "medium", "high", "urgent"] as const;
export type TaskStatus = (typeof taskStatuses)[number];
export type TaskPriority = (typeof taskPriorities)[number];

export const statusLabels: Record<TaskStatus, string> = { todo: "To Do", in_progress: "In Progress", in_review: "In Review", done: "Done" };
export const priorityLabels: Record<TaskPriority, string> = { low: "Low", medium: "Medium", high: "High", urgent: "Urgent" };
