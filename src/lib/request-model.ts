import * as z from "zod";

export const TEAMS = ["operations", "support", "finance"] as const;
export const PRIORITIES = ["low", "normal", "high"] as const;
export const STATUSES = ["open", "in_progress", "done"] as const;

export const STATUS_LABELS = {
  open: "Open",
  in_progress: "In Progress",
  done: "Done",
} as const;

export const requestSchema = z.object({
  title: z.string().trim().min(1),
  details: z.string().trim().min(1),
  team: z.enum(TEAMS),
  priority: z.enum(PRIORITIES),
});

export const createRequestSchema = requestSchema.extend({
  priority: z.enum(PRIORITIES).optional(),
});

export const statusSchema = z.enum(STATUSES);

export const workRequestSchema = requestSchema.extend({
  id: z.string().min(1),
  createdAt: z.string().min(1),
  status: statusSchema,
});

export type Request = z.infer<typeof requestSchema>;
export type CreateRequestInput = z.input<typeof createRequestSchema>;
export type WorkRequest = z.infer<typeof workRequestSchema>;
export type RequestStatus = WorkRequest["status"];
