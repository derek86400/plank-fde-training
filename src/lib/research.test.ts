import { afterEach, expect, test, vi } from "vitest";

import {
  ANTHROPIC_MODELS,
  type Completion,
  type Provider,
  type Usage,
} from "@/lib/providers";
import { research, type ResearchEvents } from "@/lib/research";
import { Session } from "@/lib/session";

afterEach(() => {
  vi.unstubAllEnvs();
});

type Script = {
  plan?: string[];
  extract?: string;
  write?: string[];
};

function scriptedProvider(script: Script = {}) {
  const calls: {
    model: string;
    system: string;
    messages: Completion["messages"];
  }[] = [];
  const plans = [
    ...(script.plan ?? ['{"policies":["expenses"],"searches":[]}']),
  ];
  const writes = [
    ...(script.write ?? [
      "Meals with customers are limited to 60 USD per person [1].",
      "\n\nSources\n[1] Expenses — /policies/expenses",
    ]),
  ];

  const provider: Provider = {
    name: "anthropic",
    models: ANTHROPIC_MODELS,
    async stream(completion: Completion, events) {
      calls.push({
        model: completion.model,
        system: completion.system,
        messages: completion.messages.map((message) => ({ ...message })),
      });

      if (completion.system.includes("plan sources")) {
        events.text(plans.shift() ?? "");
        return { inputTokens: 11, outputTokens: 5 };
      }
      if (completion.system.includes("extract facts")) {
        events.text(
          script.extract ??
            "- Meals with customers are limited to 60 USD per person.",
        );
        return { inputTokens: 21, outputTokens: 8 };
      }
      for (const delta of writes) {
        events.text(delta);
      }
      return { inputTokens: 31, outputTokens: 13 };
    },
  };

  return { provider, calls };
}

function collectEvents() {
  const steps: string[] = [];
  const deltas: string[] = [];
  const spends: { model: string; usage: Usage }[] = [];
  const on: ResearchEvents = {
    step(message) {
      steps.push(message);
    },
    text(delta) {
      deltas.push(delta);
    },
    spend(model, usage) {
      spends.push({ model, usage });
    },
  };
  return { steps, deltas, spends, on };
}

test("research reports each stage, chooses the small then large model, and cites sources", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { provider, calls } = scriptedProvider();
  const { steps, deltas, spends, on } = collectEvents();

  const answer = await research(
    "How much can I claim for a customer meal?",
    provider,
    on,
  );

  expect(steps).toEqual([
    "Planning sources",
    "Reading sources",
    "Extracting facts",
    "Writing the answer",
  ]);
  expect(calls.map((call) => call.model)).toEqual([
    "claude-haiku-5-5",
    "claude-sonnet-5-6",
    "claude-sonnet-5-6",
  ]);
  expect(spends.map((spend) => spend.model)).toEqual([
    "claude-haiku-5-5",
    "claude-sonnet-5-6",
    "claude-sonnet-5-6",
  ]);
  expect(answer).toMatch(/60 USD per person \[1\]/);
  expect(answer).toContain("Sources");
  expect(answer).toContain("[1] Expenses — /policies/expenses");
  expect(deltas.join("")).toBe(answer);
});

test("research retries once when the plan is not valid JSON", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { provider, calls } = scriptedProvider({
    plan: ["not json", '{"policies":["expenses"],"searches":[]}'],
  });
  const { spends, on } = collectEvents();

  const answer = await research(
    "How much can I claim for a customer meal?",
    provider,
    on,
  );

  const planCalls = calls.filter((call) =>
    call.system.includes("plan sources"),
  );
  expect(planCalls).toHaveLength(2);
  expect(planCalls[0]?.model).toBe("claude-haiku-5-5");
  expect(planCalls[1]?.model).toBe("claude-haiku-5-5");
  expect(planCalls[1]?.messages).toEqual([
    {
      role: "user",
      content: "How much can I claim for a customer meal?",
    },
    { role: "assistant", content: "not json" },
    {
      role: "user",
      content: expect.stringContaining("The reply was not JSON."),
    },
  ]);
  expect(spends.map((spend) => spend.model)).toEqual([
    "claude-haiku-5-5",
    "claude-haiku-5-5",
    "claude-sonnet-5-6",
    "claude-sonnet-5-6",
  ]);
  expect(answer).toContain("[1]");
});

test("research throws when the retried plan is still not valid JSON", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { provider } = scriptedProvider({
    plan: ["not json", "still not json"],
  });
  const { on } = collectEvents();

  await expect(
    research("How much can I claim for a customer meal?", provider, on),
  ).rejects.toThrow(/still not json/);
});

test("session research records each spend so /cost counts the chain", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { provider } = scriptedProvider();
  const session = new Session({ provider });
  const { on } = collectEvents();

  await session.research("How much can I claim for a customer meal?", on);

  expect(session.turns.map((turn) => turn.model)).toEqual([
    "claude-haiku-5-5",
    "claude-sonnet-5-6",
    "claude-sonnet-5-6",
  ]);
  expect(session.cost().inputTokens).toBe(63);
  expect(session.cost().outputTokens).toBe(26);
});
