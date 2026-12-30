import { afterEach, expect, test, vi } from "vitest";

import { tools } from "@/lib/tools";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("registers calculator, read_url, and save_note", () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");

  expect(tools().map((item) => item.name)).toEqual([
    "calculator",
    "read_url",
    "save_note",
  ]);
});

test("registers web_search when a Brave Search key is configured", () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "test-brave-key");

  expect(tools().map((item) => item.name)).toEqual([
    "calculator",
    "read_url",
    "save_note",
    "web_search",
  ]);
});

test("each description says when to call the tool", () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "test-brave-key");
  const registered = tools();

  expect(
    registered.find((item) => item.name === "calculator")?.description,
  ).toMatch(/any calculation/i);

  for (const item of registered) {
    expect(item.description).toMatch(/^Call it when|^Call it for/);
  }
});
