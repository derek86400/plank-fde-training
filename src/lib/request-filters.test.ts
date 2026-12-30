import { expect, test } from "vitest";

import {
  filterRequests,
  parseRequestFilters,
  requestsHref,
} from "@/lib/request-filters";
import type { WorkRequest } from "@/lib/request-model";

function request(overrides: Partial<WorkRequest>): WorkRequest {
  return {
    id: crypto.randomUUID(),
    title: "A request",
    details: "Some details.",
    team: "operations",
    priority: "normal",
    status: "open",
    createdAt: "2026-12-29T00:00:00.000Z",
    ...overrides,
  };
}

test("parses a valid team and status", () => {
  expect(parseRequestFilters({ team: "finance", status: "done" })).toEqual({
    team: "finance",
    status: "done",
  });
});

test("an empty query parses to no filters", () => {
  expect(parseRequestFilters({})).toEqual({
    team: undefined,
    status: undefined,
  });
});

test("ignores invalid values and unknown keys", () => {
  expect(
    parseRequestFilters({ team: "marketing", status: "DONE", sort: "asc" }),
  ).toEqual({ team: undefined, status: undefined });
});

test("keeps a valid filter when the other one is invalid", () => {
  expect(parseRequestFilters({ team: "support", status: "nope" })).toEqual({
    team: "support",
    status: undefined,
  });
});

test("uses the first value of a repeated key", () => {
  expect(parseRequestFilters({ team: ["support", "finance"] })).toEqual({
    team: "support",
    status: undefined,
  });
});

test("filterRequests keeps only requests matching every filter", () => {
  const requests = [
    request({ team: "support", status: "open" }),
    request({ team: "support", status: "done" }),
    request({ team: "finance", status: "open" }),
  ];

  expect(filterRequests(requests, {})).toEqual(requests);
  expect(filterRequests(requests, { team: "support" })).toEqual(
    requests.slice(0, 2),
  );
  expect(filterRequests(requests, { status: "open" })).toEqual([
    requests[0],
    requests[2],
  ]);
  expect(filterRequests(requests, { team: "support", status: "done" })).toEqual(
    [requests[1]],
  );
});

test("requestsHref builds the address for a view", () => {
  expect(requestsHref({})).toBe("/requests");
  expect(requestsHref({ team: "finance" })).toBe("/requests?team=finance");
  expect(requestsHref({ status: "in_progress" })).toBe(
    "/requests?status=in_progress",
  );
  expect(requestsHref({ team: "support", status: "done" })).toBe(
    "/requests?team=support&status=done",
  );
});
