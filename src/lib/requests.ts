import { io } from "next/cache";

import { query } from "@/lib/db";
import {
  createRequestSchema,
  statusSchema,
  workRequestSchema,
  type CreateRequestInput,
  type RequestStatus,
  type WorkRequest,
} from "@/lib/request-model";

const REQUEST_COLUMNS =
  "id, title, details, team, priority, status, created_at";

type RequestRow = {
  id: unknown;
  title: unknown;
  details: unknown;
  team: unknown;
  priority: unknown;
  status: unknown;
  created_at: unknown;
};

function parseRequest(row: RequestRow): WorkRequest {
  return workRequestSchema.parse({
    id: row.id,
    title: row.title,
    details: row.details,
    team: row.team,
    priority: row.priority,
    status: row.status,
    createdAt: row.created_at,
  });
}

export async function resetRequests(): Promise<void> {
  await query("DELETE FROM requests");
}

export async function createRequest(
  input: CreateRequestInput,
): Promise<WorkRequest> {
  await io();
  const parsed = createRequestSchema.parse(input);
  const rows = await query<RequestRow>(
    `INSERT INTO requests (${REQUEST_COLUMNS})
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING ${REQUEST_COLUMNS}`,
    [
      crypto.randomUUID(),
      parsed.title,
      parsed.details,
      parsed.team,
      parsed.priority ?? "normal",
      "open",
      new Date().toISOString(),
    ],
  );

  if (!rows[0]) {
    throw new Error("INSERT INTO requests returned no row");
  }

  return parseRequest(rows[0]);
}

export async function listRequests(): Promise<WorkRequest[]> {
  await io();
  const rows = await query<RequestRow>(
    `SELECT ${REQUEST_COLUMNS}
     FROM requests
     ORDER BY created_seq DESC`,
  );

  return rows.map(parseRequest);
}

export async function updateRequest(
  id: string,
  status: RequestStatus,
): Promise<WorkRequest | undefined> {
  await io();
  const nextStatus = statusSchema.parse(status);
  const rows = await query<RequestRow>(
    `UPDATE requests
     SET status = $2
     WHERE id = $1
     RETURNING ${REQUEST_COLUMNS}`,
    [id, nextStatus],
  );

  return rows[0] ? parseRequest(rows[0]) : undefined;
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
  const rows = await query<RequestRow>(
    `SELECT ${REQUEST_COLUMNS}
     FROM requests
     WHERE id = $1`,
    [id],
  );

  return rows[0] ? parseRequest(rows[0]) : undefined;
}
