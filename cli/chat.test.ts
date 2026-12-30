import { expect, test } from "vitest";

import { ANTHROPIC_MODELS, type Provider } from "@/lib/providers";
import { Session } from "@/lib/session";
import { SYSTEM_PROMPT } from "@/lib/system-prompt";

import { formatToolCall, handleChatLine, parseChatFlags } from "./chat";

function fakeProvider(): Provider {
  return {
    name: "anthropic",
    models: ANTHROPIC_MODELS,
    async stream(_completion, events) {
      events.text("ok");
      return { inputTokens: 10, outputTokens: 4 };
    },
  };
}

test("chat flags default to Anthropic", () => {
  expect(parseChatFlags([])).toEqual({ provider: "anthropic" });
});

test("chat flags read provider, model, effort, temperature, and max tokens", () => {
  expect(
    parseChatFlags([
      "--provider",
      "openai",
      "--model",
      "gpt-5.4-mini",
      "--effort",
      "low",
      "--temperature",
      "0.2",
      "--max-tokens",
      "256",
    ]),
  ).toEqual({
    provider: "openai",
    model: "gpt-5.4-mini",
    effort: "low",
    temperature: 0.2,
    maxTokens: 256,
  });
});

test("chat flags reject an unknown provider, effort, or sampling value", () => {
  expect(() => parseChatFlags(["--provider", "local"])).toThrow(
    'Unknown provider "local"',
  );
  expect(() => parseChatFlags(["--effort", "turbo"])).toThrow(
    'Unknown effort "turbo"',
  );
  expect(() => parseChatFlags(["--temperature", "2"])).toThrow(
    "Temperature must be a number from 0 to 1.",
  );
  expect(() => parseChatFlags(["--max-tokens", "0"])).toThrow(
    "Max tokens must be a positive integer.",
  );
});

test("/help lists the commands and /exit leaves the chat", () => {
  const session = new Session({ provider: fakeProvider() });

  expect(handleChatLine(session, "/help").output).toContain("/model");
  expect(handleChatLine(session, "/help").output).toContain("/system");
  expect(handleChatLine(session, "/help").output).toContain("/cost");
  expect(handleChatLine(session, "/help").output).toContain("/research");
  expect(handleChatLine(session, "/help").output).toContain("/exit");
  expect(handleChatLine(session, "/exit")).toEqual({ exit: true });
});

test("/model lists models with no arguments and switches with a provider and model", () => {
  const session = new Session({ provider: fakeProvider() });

  const listed = handleChatLine(session, "/model").output ?? "";
  expect(listed).toContain("claude-haiku-5-5");
  expect(listed).toContain("gpt-5.4-mini");
  expect(listed).toContain("current: anthropic claude-sonnet-5-6");

  expect(handleChatLine(session, "/model openai gpt-5.4-mini").output).toBe(
    "Using openai gpt-5.4-mini.",
  );
  expect(session.provider.name).toBe("openai");
  expect(session.model).toBe("gpt-5.4-mini");
});

test("/system shows or replaces the prompt", () => {
  const session = new Session({ provider: fakeProvider() });

  expect(handleChatLine(session, "/system").output).toBe(SYSTEM_PROMPT);
  expect(handleChatLine(session, "/system Answer in one word.").output).toBe(
    "System prompt updated.",
  );
  expect(session.system).toBe("Answer in one word.");
  expect(handleChatLine(session, "/system").output).toBe("Answer in one word.");
});

test("/cost reports tokens and dollars", async () => {
  const session = new Session({
    provider: fakeProvider(),
    model: "claude-haiku-5-5",
  });
  await session.send("Hi", () => {});

  // Haiku: 10 * $0.10/M + 4 * $0.50/M = $0.000003
  expect(handleChatLine(session, "/cost").output).toBe(
    "tokens: 10 in, 4 out\ncost: $0.000003",
  );
});

test("/research needs a question and otherwise starts the chain", () => {
  const session = new Session({ provider: fakeProvider() });

  expect(handleChatLine(session, "/research").output).toBe(
    "Usage: /research <question>",
  );
  expect(
    handleChatLine(
      session,
      "/research How much can a support agent refund without approval?",
    ),
  ).toEqual({
    research: "How much can a support agent refund without approval?",
  });
});

test("a plain line is sent to the model", () => {
  const session = new Session({ provider: fakeProvider() });
  expect(handleChatLine(session, "What is the leave policy?")).toEqual({
    send: "What is the leave policy?",
  });
});

test("a tool call is shown with its input", () => {
  expect(
    formatToolCall({
      name: "calculator",
      input: { expression: "1234 * 5678" },
      result: "7006652",
      failed: false,
    }),
  ).toContain('calculator {"expression":"1234 * 5678"}');
});
