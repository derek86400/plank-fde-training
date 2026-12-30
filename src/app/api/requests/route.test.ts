import { beforeEach, expect, test } from "vitest";

import { resetRequests } from "@/lib/requests";

import { GET, POST } from "./route";
import {
  getRequestsResponseSchema,
  postRequestsResponseSchema,
  requestsErrorResponseSchema,
} from "./types";

beforeEach(async () => {
  await resetRequests();
});

test("GET /api/requests returns every request", async () => {
  await POST(
    new Request("http://localhost/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "Replace the lobby printer",
        details: "The tray jams on every third page.",
        team: "operations",
        priority: "high",
      }),
    }),
  );

  const response = await GET();
  const body = getRequestsResponseSchema.parse(await response.json());

  expect(response.status).toBe(200);
  expect(body).toHaveLength(1);
  expect(body[0]?.title).toBe("Replace the lobby printer");
});

test("POST /api/requests creates a request", async () => {
  const response = await POST(
    new Request("http://localhost/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "  Need a VPN seat  ",
        details: "Contractor starts Monday.",
        team: "support",
      }),
    }),
  );
  const body = postRequestsResponseSchema.parse(await response.json());

  expect(response.status).toBe(201);
  expect(body.title).toBe("Need a VPN seat");
  expect(body.priority).toBe("normal");
  expect(body.status).toBe("open");
});

test("POST /api/requests returns 400 with issues for invalid input", async () => {
  const response = await POST(
    new Request("http://localhost/api/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: "   ",
        details: "",
        team: "sales",
      }),
    }),
  );
  const body = requestsErrorResponseSchema.parse(await response.json());

  expect(response.status).toBe(400);
  expect(body.issues.length).toBeGreaterThan(0);
});
