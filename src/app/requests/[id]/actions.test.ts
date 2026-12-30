import { beforeEach, expect, test, vi } from "vitest";

import { createRequest, getRequest, resetRequests } from "@/lib/requests";

import { changeStatus } from "./actions";

const refresh = vi.fn();
const notFound = vi.fn(() => {
  throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
});

vi.mock("next/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/cache")>()),
  refresh: () => refresh(),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
}));

function statusForm(status: string): FormData {
  const data = new FormData();
  data.set("status", status);
  return data;
}

async function openRequest() {
  return createRequest({
    title: "Fix the badge reader",
    details: "The side door reader is offline.",
    team: "operations",
  });
}

beforeEach(async () => {
  await resetRequests();
  refresh.mockClear();
  notFound.mockClear();
});

test("changeStatus sets the status and refreshes the page", async () => {
  const request = await openRequest();

  await changeStatus(request.id, statusForm("done"));

  expect((await getRequest(request.id))?.status).toBe("done");
  expect(refresh).toHaveBeenCalledOnce();
});

test("changeStatus answers with a 404 for an unknown id", async () => {
  await expect(changeStatus("missing", statusForm("done"))).rejects.toThrow(
    "NEXT_HTTP_ERROR_FALLBACK;404",
  );

  expect(notFound).toHaveBeenCalledOnce();
  expect(refresh).not.toHaveBeenCalled();
});

test("changeStatus rejects an invalid or missing status", async () => {
  const request = await openRequest();

  await expect(
    changeStatus(request.id, statusForm("archived")),
  ).rejects.toThrow("Invalid status");
  await expect(changeStatus(request.id, new FormData())).rejects.toThrow(
    "Invalid status",
  );

  expect((await getRequest(request.id))?.status).toBe("open");
  expect(refresh).not.toHaveBeenCalled();
});
