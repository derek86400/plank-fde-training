// One interface for both model providers. The first model in each list is the default.

import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";

import { getAnthropicApiKey, getOpenAiApiKey } from "@/lib/config";
import type { Tool } from "@/lib/tools";

export type TokenPrice = {
  input: number;
  output: number;
};

export type Model = {
  id: string;
  /** Published USD price per million tokens. */
  pricePerMillion: TokenPrice;
};

export type Message = {
  role: "user" | "assistant";
  content: string;
};

export type Effort = "none" | "low" | "medium" | "high" | "xhigh" | "max";

export type Completion = {
  model: string;
  system: string;
  messages: Message[];
  maxTokens: number;
  temperature?: number;
  effort?: Effort;
  tools?: readonly Tool[];
};

export type Usage = {
  inputTokens: number;
  outputTokens: number;
};

export type ToolCall = {
  name: string;
  input: unknown;
  result: string;
  failed: boolean;
};

export type StreamEvents = {
  text(delta: string): void;
  tool(call: ToolCall): void;
};

export type Provider = {
  name: string;
  models: readonly Model[];
  stream(completion: Completion, events: StreamEvents): Promise<Usage>;
};

// Haiku 5.5 publishes a higher rate above 100,000 input tokens. This list
// keeps the rate for shorter prompts.
export const ANTHROPIC_MODELS = [
  { id: "claude-sonnet-5-6", pricePerMillion: { input: 2, output: 10 } },
  { id: "claude-opus-5-6", pricePerMillion: { input: 4, output: 20 } },
  { id: "claude-haiku-5-5", pricePerMillion: { input: 0.1, output: 0.5 } },
] as const satisfies readonly Model[];

export const OPENAI_MODELS = [
  { id: "gpt-6.2-sol", pricePerMillion: { input: 2, output: 10 } },
  { id: "gpt-6.3-astra", pricePerMillion: { input: 8, output: 40 } },
  { id: "gpt-6.1-terra", pricePerMillion: { input: 1, output: 5 } },
  { id: "gpt-6-luna", pricePerMillion: { input: 0.1, output: 0.5 } },
  { id: "gpt-5.4-mini", pricePerMillion: { input: 0.75, output: 4.5 } },
] as const satisfies readonly Model[];

export function defaultModel(models: readonly Model[]): Model {
  const model = models[0];
  if (!model) {
    throw new Error("A provider needs at least one model");
  }
  return model;
}

export type ProviderOptions = {
  fetch?: typeof fetch;
};

const MAX_RETRIES = 3;

export function anthropic(options: ProviderOptions = {}): Provider {
  let client: Anthropic | undefined;

  return {
    name: "anthropic",
    models: ANTHROPIC_MODELS,
    async stream(completion, events) {
      // Build the SDK client on the first request so a missing key fails here,
      // not when the provider is chosen.
      client ??= new Anthropic({
        apiKey: getAnthropicApiKey() ?? null,
        maxRetries: MAX_RETRIES,
        fetch: options.fetch,
      });

      const effort =
        completion.effort && completion.effort !== "none"
          ? completion.effort
          : undefined;
      const stream = client.messages.stream({
        model: completion.model,
        max_tokens: completion.maxTokens,
        system: completion.system,
        messages: completion.messages,
        ...(effort ? { output_config: { effort } } : {}),
      });

      stream.on("text", (delta) => {
        events.text(delta);
      });
      const message = await stream.finalMessage();
      return {
        inputTokens: message.usage.input_tokens,
        outputTokens: message.usage.output_tokens,
      };
    },
  };
}

export function openai(options: ProviderOptions = {}): Provider {
  let client: OpenAI | undefined;

  return {
    name: "openai",
    models: OPENAI_MODELS,
    async stream(completion, events) {
      client ??= new OpenAI({
        apiKey: getOpenAiApiKey() ?? null,
        maxRetries: MAX_RETRIES,
        fetch: options.fetch,
      });

      const stream = await client.responses.create({
        model: completion.model,
        instructions: completion.system,
        input: completion.messages.map((message) => ({
          role: message.role,
          content: message.content,
        })),
        max_output_tokens: completion.maxTokens,
        stream: true,
        ...(completion.temperature !== undefined
          ? { temperature: completion.temperature }
          : {}),
        ...(completion.effort
          ? { reasoning: { effort: completion.effort } }
          : {}),
      });

      let usage: Usage | undefined;
      for await (const event of stream) {
        if (event.type === "response.output_text.delta") {
          events.text(event.delta);
        } else if (
          event.type === "response.completed" ||
          event.type === "response.incomplete"
        ) {
          const responseUsage = event.response.usage;
          if (responseUsage) {
            usage = {
              inputTokens: responseUsage.input_tokens,
              outputTokens: responseUsage.output_tokens,
            };
          }
        } else if (event.type === "response.failed") {
          throw new Error(
            event.response.error?.message ?? "OpenAI response failed",
          );
        } else if (event.type === "error") {
          throw new Error(event.message);
        }
      }

      if (!usage) {
        throw new Error("OpenAI stream ended without usage");
      }
      return usage;
    },
  };
}
