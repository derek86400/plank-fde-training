import { expect, test } from "vitest";

import { anthropic } from "@/lib/providers";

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
