import { beforeEach, expect, test, vi } from "vitest";

import { listRequests, resetRequests } from "@/lib/requests";

import { submitRequest, type RequestFormState } from "./actions";

const redirect = vi.fn((path: string) => {
  throw new Error(`NEXT_REDIRECT:${path}`);
});

vi.mock("next/navigation", () => ({
  redirect: (path: string) => redirect(path),
}));

const initialState: RequestFormState = {
  errors: {},
  values: {
    title: "",
    details: "",
    team: "operations",
    priority: "normal",
  },
  revision: 0,
};

function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) {
    data.set(name, value);
  }
  return data;
}

beforeEach(async () => {
  await resetRequests();
  redirect.mockClear();
});

test("submitRequest returns field errors and keeps the typed values", async () => {
  const state = await submitRequest(
    initialState,
    formData({
      title: "   ",
      details: "Need a decision today.",
      team: "finance",
      priority: "high",
    }),
  );

  expect(state.errors.title?.[0]).toBeTruthy();
  expect(state.values).toEqual({
    title: "   ",
    details: "Need a decision today.",
    team: "finance",
    priority: "high",
  });
  expect(await listRequests()).toEqual([]);
  expect(redirect).not.toHaveBeenCalled();
});

test("submitRequest creates the request and redirects to the list", async () => {
  await expect(
    submitRequest(
      initialState,
      formData({
        title: "  Order standing desks  ",
        details: "Two desks for the new finance hires.",
        team: "finance",
        priority: "normal",
      }),
    ),
  ).rejects.toThrow("NEXT_REDIRECT:/requests");

  const requests = await listRequests();
  expect(requests).toHaveLength(1);
  expect(requests[0]?.title).toBe("Order standing desks");
  expect(redirect).toHaveBeenCalledWith("/requests");
});
