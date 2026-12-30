import { expect, test } from "vitest";

import { parseChatFlags } from "./chat";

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
