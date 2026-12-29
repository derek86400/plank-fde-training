import { expect, test } from "vitest";

import { POST } from "./route";
import { echoErrorResponseSchema, echoResponseSchema } from "./types";

test("POST /api/echo returns the message", async () => {
  const response = await POST(
    new Request("http://localhost/api/echo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "  hello  " }),
    }),
  );
  const body = echoResponseSchema.parse(await response.json());

  expect(response.status).toBe(200);
  expect(body.message).toBe("hello");
});

test("POST /api/echo returns 400 with issues for invalid input", async () => {
  const response = await POST(
    new Request("http://localhost/api/echo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: "   " }),
    }),
  );
  const body = echoErrorResponseSchema.parse(await response.json());

  expect(response.status).toBe(400);
  expect(body.issues.length).toBeGreaterThan(0);
});
