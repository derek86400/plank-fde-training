import { io } from "next/cache";

import {
  createRequestSchema,
  statusSchema,
  workRequestSchema,
  type CreateRequestInput,
  type RequestStatus,
  type WorkRequest,
} from "@/lib/request-model";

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
