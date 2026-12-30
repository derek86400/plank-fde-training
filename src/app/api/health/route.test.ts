import { expect, test, vi } from "vitest";

import { query } from "@/lib/db";

import { GET } from "./route";

vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  connection: async () => {},
}));

vi.mock("@/lib/db", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/db")>()),
  query: vi.fn(),
}));

const queryMock = vi.mocked(query);

test("GET /api/health runs select 1 and returns ok", async () => {
  queryMock.mockResolvedValueOnce([{ "?column?": 1 }]);

  const response = await GET();
  const body = await response.json();

  expect(queryMock).toHaveBeenCalledWith("select 1");
  expect(response.status).toBe(200);
  expect(body.status).toBe("ok");
  expect(body.commit).toBeTruthy();
});

test("GET /api/health answers 503 when the database is unreachable", async () => {
  queryMock.mockRejectedValueOnce(new Error("connect ECONNREFUSED"));

  const response = await GET();
  const body = await response.json();

  expect(response.status).toBe(503);
  expect(body.status).toBe("error");
});
