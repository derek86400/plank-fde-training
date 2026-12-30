import { expect, test } from "vitest";

import { anthropic, type ToolCall } from "@/lib/providers";
import { tools } from "@/lib/tools";

test("Haiku answers a live sky-color question and reports usage", async () => {
  const chunks: string[] = [];
  const usage = await anthropic().stream(
    {
      model: "claude-haiku-5-5",
      system: "Answer in one word.",
      messages: [
        { role: "user", content: "What color is a clear daytime sky?" },
      ],
      maxTokens: 32,
    },
    {
      text(text) {
        chunks.push(text);
      },
      tool() {},
    },
  );

  expect(chunks.join("").toLowerCase()).toContain("blue");
  expect(usage.inputTokens).toBeGreaterThan(0);
  expect(usage.outputTokens).toBeGreaterThan(0);
});

test("Haiku multiplies two numbers through the calculator", async () => {
  const chunks: string[] = [];
  const calls: ToolCall[] = [];
  const usage = await anthropic().stream(
    {
      model: "claude-haiku-5-5",
      system: "Use the calculator for every calculation.",
      messages: [{ role: "user", content: "What is 1234 * 5678?" }],
      maxTokens: 256,
      tools: tools(),
    },
    {
      text(text) {
        chunks.push(text);
      },
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(calls).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        name: "calculator",
        failed: false,
        result: "7006652",
      }),
    ]),
  );
  expect(chunks.join("").replace(/,/g, "")).toContain("7006652");
  expect(usage.inputTokens).toBeGreaterThan(0);
  expect(usage.outputTokens).toBeGreaterThan(0);
});
