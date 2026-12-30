import { beforeEach, expect, test } from "vitest";
import * as z from "zod";

import {
  requestSchema,
  workRequestSchema,
  type Request,
  type RequestStatus,
  type WorkRequest,
} from "@/lib/request-model";
import {
  countRequestsByStatus,
  createRequest,
  getRequest,
  listRequests,
  resetRequests,
  updateRequestStatus,
} from "@/lib/requests";

beforeEach(() => {
  resetRequests();
});

test("a request with title, details, team and priority passes the schema", () => {
  const input = {
    title: "Replace the lobby printer",
    details: "The tray jams on every third page.",
    team: "operations",
    priority: "high",
  } satisfies Request;

  expect(requestSchema.parse(input)).toEqual(input);
});

test("createRequest trims title and details", async () => {
  const created = await createRequest({
    title: "  Need a VPN seat  ",
    details: "  Contractor starts Monday.  ",
    team: "support",
    priority: "low",
  });

  expect(created.title).toBe("Need a VPN seat");
  expect(created.details).toBe("Contractor starts Monday.");
});

test("createRequest rejects title or details that are empty after trimming", async () => {
  await expect(
    createRequest({
      title: "   ",
      details: "Need a decision today.",
      team: "finance",
    }),
  ).rejects.toBeInstanceOf(z.ZodError);

  await expect(
    createRequest({
      title: "Approve the invoice",
      details: "\n\t",
      team: "finance",
    }),
  ).rejects.toBeInstanceOf(z.ZodError);
});

test("createRequest fills id, createdAt, open status and normal priority", async () => {
  const created = await createRequest({
    title: "Order standing desks",
    details: "Two desks for the new finance hires.",
    team: "finance",
  });

  expect(created.id.length).toBeGreaterThan(0);
  expect(created.createdAt.length).toBeGreaterThan(0);
  expect(Number.isNaN(Date.parse(created.createdAt))).toBe(false);
  expect(created.status).toBe("open");
  expect(created.priority).toBe("normal");
  expect(workRequestSchema.parse(created)).toEqual(created);
});

test("listRequests returns every request newest first from globalThis", async () => {
  const first = await createRequest({
    title: "First request",
    details: "Created first.",
    team: "operations",
    priority: "normal",
  });
  const second = await createRequest({
    title: "Second request",
    details: "Created second.",
    team: "support",
    priority: "high",
  });

  const listed = await listRequests();
  const shared = (
    globalThis as typeof globalThis & {
      workbotRequests?: WorkRequest[];
    }
  ).workbotRequests;

  expect(listed.map((request) => request.id)).toEqual([second.id, first.id]);
  expect(shared?.map((request) => request.id)).toEqual([second.id, first.id]);
});

test("countRequestsByStatus returns 0 for every status when there are no requests", () => {
  expect(countRequestsByStatus([])).toEqual({
    open: 0,
    in_progress: 0,
    done: 0,
  });
});

test("countRequestsByStatus counts each status", async () => {
  const open = await createRequest({
    title: "Open request",
    details: "Still waiting.",
    team: "operations",
  });
  const inProgress = workRequestSchema.parse({
    ...open,
    id: "in-progress-1",
    status: "in_progress",
  });
  const done = workRequestSchema.parse({
    ...open,
    id: "done-1",
    status: "done",
  });

  expect(countRequestsByStatus([open, inProgress, done, open])).toEqual({
    open: 2,
    in_progress: 1,
    done: 1,
  });
});

test("getRequest finds a created request by id", async () => {
  const created = await createRequest({
    title: "Order new badges",
    details: "Three new starters next week.",
    team: "operations",
  });

  expect(await getRequest(created.id)).toEqual(created);
});

test("getRequest returns undefined for an unknown id", async () => {
  await createRequest({
    title: "Order new badges",
    details: "Three new starters next week.",
    team: "operations",
  });

  expect(await getRequest("no-such-id")).toBeUndefined();
});

test("updateRequestStatus sets the status and keeps the request's place", async () => {
  const first = await createRequest({
    title: "First request",
    details: "Created first.",
    team: "operations",
  });
  const second = await createRequest({
    title: "Second request",
    details: "Created second.",
    team: "support",
  });

  const updated = await updateRequestStatus(first.id, "in_progress");

  expect(updated).toEqual({ ...first, status: "in_progress" });
  expect(await getRequest(first.id)).toEqual(updated);
  expect((await listRequests()).map((request) => request.id)).toEqual([
    second.id,
    first.id,
  ]);
});

test("updateRequestStatus returns undefined for an unknown id", async () => {
  expect(await updateRequestStatus("missing", "done")).toBeUndefined();
});

test("updateRequestStatus rejects an invalid status", async () => {
  const created = await createRequest({
    title: "Order toner",
    details: "The printer is out.",
    team: "operations",
  });

  await expect(
    updateRequestStatus(created.id, "archived" as RequestStatus),
  ).rejects.toBeInstanceOf(z.ZodError);
  expect((await getRequest(created.id))?.status).toBe("open");
});
