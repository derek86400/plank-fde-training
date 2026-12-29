import { io } from "next/cache";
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

const REQUESTS_KEY = "workbotRequests";

type RequestsGlobal = typeof globalThis & {
  [REQUESTS_KEY]?: WorkRequest[];
};

function getRequestStore(): WorkRequest[] {
  const globalStore = globalThis as RequestsGlobal;
  globalStore[REQUESTS_KEY] ??= [];
  return globalStore[REQUESTS_KEY];
}

export function resetRequests(): void {
  getRequestStore().length = 0;
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<WorkRequest> {
  await io();
  const parsed = createRequestSchema.parse(input);
  const request = workRequestSchema.parse({
    id: crypto.randomUUID(),
    title: parsed.title,
    details: parsed.details,
    team: parsed.team,
    priority: parsed.priority ?? "normal",
    status: "open",
    createdAt: new Date().toISOString(),
  });

  getRequestStore().unshift(request);
  return request;
}

export async function listRequests(): Promise<WorkRequest[]> {
  await io();
  return [...getRequestStore()];
}

export async function updateRequestStatus(
  id: string,
  status: RequestStatus,
): Promise<WorkRequest | undefined> {
  await io();
  const nextStatus = statusSchema.parse(status);
  const store = getRequestStore();
  const index = store.findIndex((request) => request.id === id);

  if (index === -1) {
    return undefined;
  }

  const updated = workRequestSchema.parse({
    ...store[index],
    status: nextStatus,
  });
  store[index] = updated;
  return updated;
}

export function countRequestsByStatus(
  requests: readonly WorkRequest[],
): Record<RequestStatus, number> {
  const counts: Record<RequestStatus, number> = {
    open: 0,
    in_progress: 0,
    done: 0,
  };

  for (const request of requests) {
    counts[request.status] += 1;
  }

  return counts;
}

export async function getRequest(id: string): Promise<WorkRequest | undefined> {
  await io();
  return getRequestStore().find((request) => request.id === id);
}
