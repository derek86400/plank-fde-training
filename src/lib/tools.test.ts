import { afterEach, expect, test, vi } from "vitest";

import { run, tool, tools } from "@/lib/tools";
import * as z from "zod";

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

test("run finds the tool, parses input, and returns its text", async () => {
  await expect(
    run(tools(), "calculator", { expression: "1234 * 5678" }),
  ).resolves.toEqual({
    name: "calculator",
    input: { expression: "1234 * 5678" },
    result: "7006652",
    failed: false,
  });
});

test("run returns error results for unknown tools, bad input, and failures", async () => {
  const execute = vi.fn(() => {
    throw new Error("Try a different value.");
  });
  const registry = [
    tool({
      name: "example",
      description: "Call it when testing the shared run function.",
      input: z.object({ value: z.string() }),
      run: execute,
    }),
  ];

  await expect(run(registry, "missing", { value: "one" })).resolves.toEqual({
    name: "missing",
    input: { value: "one" },
    result: 'Unknown tool "missing". Choose one of: example.',
    failed: true,
  });
  await expect(run(registry, "example", { value: 42 })).resolves.toMatchObject({
    name: "example",
    failed: true,
    result: expect.stringContaining("Invalid input for example"),
  });
  expect(execute).not.toHaveBeenCalled();

  await expect(run(registry, "example", '{"value":"one"}')).resolves.toEqual({
    name: "example",
    input: { value: "one" },
    result: "Try a different value.",
    failed: true,
  });
  expect(execute).toHaveBeenCalledWith({ value: "one" });

  await expect(run(registry, "example", "{")).resolves.toEqual({
    name: "example",
    input: "{",
    result: "Tool arguments must be a complete JSON object.",
    failed: true,
  });
});
