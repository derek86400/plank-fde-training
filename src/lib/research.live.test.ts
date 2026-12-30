import { expect, test } from "vitest";

import { anthropic, type Provider, type Usage } from "@/lib/providers";
import { research } from "@/lib/research";

test("the small model cites the refunds policy in both research roles", async () => {
  const models: string[] = [];
  const answer = await research(
    "How much can a support agent refund without approval?",
    smallAnthropic(),
    {
      step() {},
      text() {},
      spend(model: string, _usage: Usage) {
        models.push(model);
      },
    },
  );

  expect(models.length).toBeGreaterThan(1);
  expect(models.every((model) => model === "claude-haiku-5-5")).toBe(true);
  expect(answer).toMatch(/\[\d+\]/);
  expect(answer.toLowerCase()).toMatch(/refund/);
  expect(answer.replace(/,/g, "")).toContain("200");
  expect(answer.toLowerCase()).toMatch(/refunds/);
});

function smallAnthropic(): Provider {
  const provider = anthropic();
  const small = provider.models.find(
    (model) => model.id === "claude-haiku-5-5",
  );
  if (!small) {
    throw new Error("Anthropic needs the small Haiku model");
  }
  return { ...provider, models: [small] };
}
