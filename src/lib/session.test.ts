import { expect, test } from "vitest";

import {
  ANTHROPIC_MODELS,
  OPENAI_MODELS,
  type Completion,
  type Provider,
  type Usage,
} from "@/lib/providers";
import { Session } from "@/lib/session";
import { SYSTEM_PROMPT } from "@/lib/system-prompt";

function fakeProvider(
  stream: Provider["stream"] = async (_completion, events) => {
    events.text("ok");
    return { inputTokens: 1, outputTokens: 1 };
  },
): Provider {
  return {
    name: "fake",
    models: ANTHROPIC_MODELS,
    stream,
  };
}

test("a session holds the provider, model, prompt, history, and turns", () => {
  const provider = fakeProvider();
  const session = new Session({ provider });

  expect(session.provider).toBe(provider);
  expect(session.model).toBe("claude-sonnet-5-6");
  expect(session.system).toBe(SYSTEM_PROMPT);
  expect(session.messages).toEqual([]);
  expect(session.turns).toEqual([]);
});

test("a session can start on a chosen model and prompt", () => {
  const session = new Session({
    provider: fakeProvider(),
    model: "claude-haiku-5-5",
    system: "Answer in one word.",
  });

  expect(session.model).toBe("claude-haiku-5-5");
  expect(session.system).toBe("Answer in one word.");
});

test("send streams one reply and keeps both messages for the next turn", async () => {
  const seen: Completion[] = [];
  const replies = ["Hello", "Still here"];
  const session = new Session({
    provider: fakeProvider(async (completion, events) => {
      seen.push({
        ...completion,
        messages: completion.messages.map((message) => ({ ...message })),
      });
      const reply = replies[seen.length - 1] ?? "";
      events.text(reply.slice(0, 2));
      events.text(reply.slice(2));
      return { inputTokens: 8, outputTokens: 3 } satisfies Usage;
    }),
    system: "Answer in one word.",
    maxTokens: 32,
    temperature: 0.2,
    effort: "low",
  });

  const firstDeltas: string[] = [];
  const firstUsage = await session.send("Hi", (text) => {
    firstDeltas.push(text);
  });

  expect(firstDeltas).toEqual(["He", "llo"]);
  expect(firstUsage).toEqual({ inputTokens: 8, outputTokens: 3 });
  expect(session.messages).toEqual([
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello" },
  ]);
  expect(session.turns).toEqual([
    {
      user: "Hi",
      assistant: "Hello",
      model: "claude-sonnet-5-6",
      usage: { inputTokens: 8, outputTokens: 3 },
      pricePerMillion: { input: 2, output: 10 },
    },
  ]);

  await session.send("Again", () => {});

  expect(seen[0]).toMatchObject({
    model: "claude-sonnet-5-6",
    system: "Answer in one word.",
    maxTokens: 32,
    temperature: 0.2,
    effort: "low",
  });
  expect(seen[0]?.tools?.map((tool) => tool.name)).toEqual(
    expect.arrayContaining(["calculator", "read_url", "save_note"]),
  );
  expect(seen[1]?.messages).toEqual([
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello" },
    { role: "user", content: "Again" },
  ]);
  expect(session.messages).toEqual([
    { role: "user", content: "Hi" },
    { role: "assistant", content: "Hello" },
    { role: "user", content: "Again" },
    { role: "assistant", content: "Still here" },
  ]);
});

test("send reports each tool call as it happens", async () => {
  const session = new Session({
    provider: fakeProvider(async (_completion, events) => {
      events.tool({
        name: "calculator",
        input: { expression: "1+1" },
        result: "2",
        failed: false,
      });
      events.text("2");
      return { inputTokens: 4, outputTokens: 1 };
    }),
  });

  const calls: string[] = [];
  await session.send(
    "What is 1+1?",
    () => {},
    (call) => {
      calls.push(`${call.name} ${JSON.stringify(call.input)}`);
    },
  );

  expect(calls).toEqual(['calculator {"expression":"1+1"}']);
});

test("a turn that fails leaves nothing in the history", async () => {
  let calls = 0;
  const session = new Session({
    provider: fakeProvider(async (_completion, events) => {
      calls += 1;
      if (calls === 1) {
        events.text("Hello");
        return { inputTokens: 4, outputTokens: 2 };
      }
      events.text("par");
      throw new Error("provider failed");
    }),
  });

  await session.send("Hi", () => {});
  const before = {
    messages: session.messages.map((message) => ({ ...message })),
    turns: session.turns.map((turn) => ({ ...turn })),
  };

  await expect(session.send("Again", () => {})).rejects.toThrow(
    "provider failed",
  );

  expect(session.messages).toEqual(before.messages);
  expect(session.turns).toEqual(before.turns);
  expect(session.cost()).toEqual({
    inputTokens: 4,
    outputTokens: 2,
    dollars: 0.000028,
    unpricedModels: [],
  });
});

test("a first turn that fails leaves the history empty", async () => {
  const session = new Session({
    provider: fakeProvider(async (_completion, events) => {
      events.text("par");
      throw new Error("provider failed");
    }),
  });

  await expect(session.send("Hi", () => {})).rejects.toThrow("provider failed");

  expect(session.messages).toEqual([]);
  expect(session.turns).toEqual([]);
  expect(session.cost()).toEqual({
    inputTokens: 0,
    outputTokens: 0,
    dollars: 0,
    unpricedModels: [],
  });
});

test("use switches the provider and model without clearing the conversation", async () => {
  const seen: Completion[] = [];
  const anthropic = fakeProvider(async (completion, events) => {
    seen.push({
      ...completion,
      messages: completion.messages.map((message) => ({ ...message })),
    });
    events.text("from anthropic");
    return { inputTokens: 5, outputTokens: 2 };
  });
  const openai: Provider = {
    name: "openai",
    models: OPENAI_MODELS,
    async stream(completion, events) {
      seen.push({
        ...completion,
        messages: completion.messages.map((message) => ({ ...message })),
      });
      events.text("from openai");
      return { inputTokens: 6, outputTokens: 3 };
    },
  };
  const session = new Session({ provider: anthropic });

  await session.send("Hi", () => {});
  session.use(openai, "gpt-5.4-mini");
  await session.send("Again", () => {});

  expect(session.provider).toBe(openai);
  expect(session.model).toBe("gpt-5.4-mini");
  expect(seen[1]?.model).toBe("gpt-5.4-mini");
  expect(seen[1]?.messages).toEqual([
    { role: "user", content: "Hi" },
    { role: "assistant", content: "from anthropic" },
    { role: "user", content: "Again" },
  ]);
  expect(session.turns.map((turn) => turn.model)).toEqual([
    "claude-sonnet-5-6",
    "gpt-5.4-mini",
  ]);
});

test("cost prices each turn by the model that answered it", async () => {
  const anthropic = fakeProvider(async (_completion, events) => {
    events.text("one");
    return { inputTokens: 1_000_000, outputTokens: 500_000 };
  });
  const openai: Provider = {
    name: "openai",
    models: OPENAI_MODELS,
    async stream(_completion, events) {
      events.text("two");
      return { inputTokens: 1_000_000, outputTokens: 1_000_000 };
    },
  };
  const session = new Session({
    provider: anthropic,
    model: "claude-haiku-5-5",
  });

  await session.send("Hi", () => {});
  session.use(openai, "gpt-5.4-mini");
  await session.send("Again", () => {});

  // Haiku: 1M * $0.10 + 0.5M * $0.50 = $0.35
  // gpt-5.4-mini: 1M * $0.75 + 1M * $4.50 = $5.25
  expect(session.cost()).toEqual({
    inputTokens: 2_000_000,
    outputTokens: 1_500_000,
    dollars: 5.6,
    unpricedModels: [],
  });
});

test("record adds a chain call to the session cost", () => {
  const session = new Session({
    provider: fakeProvider(),
    model: "claude-haiku-5-5",
  });

  session.record("claude-haiku-5-5", { inputTokens: 10, outputTokens: 4 });
  session.record("claude-sonnet-5-6", {
    inputTokens: 1_000_000,
    outputTokens: 500_000,
  });

  // Haiku: 10 * $0.10/M + 4 * $0.50/M = $0.000003
  // Sonnet: 1M * $2 + 0.5M * $10 = $7
  expect(session.cost()).toEqual({
    inputTokens: 1_000_010,
    outputTokens: 500_004,
    dollars: 7.000003,
    unpricedModels: [],
  });
});

test("cost names a model that has no published price", async () => {
  const session = new Session({
    provider: fakeProvider(async (_completion, events) => {
      events.text("ok");
      return { inputTokens: 10, outputTokens: 4 };
    }),
    model: "custom-unlisted",
  });

  await session.send("Hi", () => {});

  expect(session.cost()).toEqual({
    inputTokens: 10,
    outputTokens: 4,
    dollars: 0,
    unpricedModels: ["custom-unlisted"],
  });
});
