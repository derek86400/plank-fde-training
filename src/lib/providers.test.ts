import { expect, test } from "vitest";

import { ANTHROPIC_MODELS, OPENAI_MODELS, defaultModel } from "@/lib/providers";

test("the first model in each list is the default", () => {
  expect(defaultModel(ANTHROPIC_MODELS).id).toBe("claude-sonnet-5-6");
  expect(defaultModel(OPENAI_MODELS).id).toBe("gpt-6.2-sol");
});

test("each model carries its published price per million tokens", () => {
  expect(ANTHROPIC_MODELS).toEqual([
    {
      id: "claude-sonnet-5-6",
      pricePerMillion: { input: 2, output: 10 },
    },
    {
      id: "claude-opus-5-6",
      pricePerMillion: { input: 4, output: 20 },
    },
    {
      id: "claude-haiku-5-5",
      pricePerMillion: { input: 0.1, output: 0.5 },
    },
  ]);

  expect(OPENAI_MODELS).toContainEqual({
    id: "gpt-5.4-mini",
    pricePerMillion: { input: 0.75, output: 4.5 },
  });
});
