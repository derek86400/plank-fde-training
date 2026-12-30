// One interface for both model providers. The first model in each list is the default.

import Anthropic from "@anthropic-ai/sdk";
import type {
  ContentBlockParam,
  MessageParam,
  Tool as AnthropicTool,
  ToolUseBlock,
} from "@anthropic-ai/sdk/resources/messages";
import OpenAI from "openai";
import type {
  FunctionTool,
  Response,
  ResponseFunctionToolCall,
  ResponseInputItem,
} from "openai/resources/responses/responses";

import { getAnthropicApiKey, getOpenAiApiKey } from "@/lib/config";
import { jsonSchema, run, type Tool } from "@/lib/tools";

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
const MAX_TOOL_ROUNDS = 8;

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
      const registry = completion.tools ?? [];
      const definitions = anthropicTools(registry);
      const messages: MessageParam[] = completion.messages.map((message) => ({
        role: message.role,
        content: message.content,
      }));
      const usage = emptyUsage();

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const stream = client.messages.stream({
          model: completion.model,
          max_tokens: completion.maxTokens,
          system: completion.system,
          messages,
          ...(effort ? { output_config: { effort } } : {}),
          ...(definitions.length > 0 ? { tools: definitions } : {}),
        });

        stream.on("text", (delta) => {
          events.text(delta);
        });
        const message = await stream.finalMessage();
        addUsage(usage, {
          inputTokens: message.usage.input_tokens,
          outputTokens: message.usage.output_tokens,
        });

        // Only a finished tool call continues the turn. max_tokens, end_turn,
        // and every other stop reason return without running tools.
        if (message.stop_reason !== "tool_use") {
          return usage;
        }

        const calls = message.content.filter(
          (block): block is ToolUseBlock => block.type === "tool_use",
        );
        if (calls.length === 0) {
          return usage;
        }

        const results = await Promise.all(
          calls.map(async (call) => {
            const result = await run(registry, call.name, call.input);
            events.tool(result);
            return {
              type: "tool_result" as const,
              tool_use_id: call.id,
              content: result.result,
              is_error: result.failed,
            };
          }),
        );

        messages.push({
          role: "assistant",
          content: message.content as ContentBlockParam[],
        });
        messages.push({ role: "user", content: results });
      }

      return usage;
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

      const registry = completion.tools ?? [];
      const definitions = openaiTools(registry);
      const input: ResponseInputItem[] = completion.messages.map((message) => ({
        role: message.role,
        content: message.content,
      }));
      const usage = emptyUsage();

      for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
        const stream = await client.responses.create({
          model: completion.model,
          instructions: completion.system,
          input,
          max_output_tokens: completion.maxTokens,
          stream: true,
          ...(completion.temperature !== undefined
            ? { temperature: completion.temperature }
            : {}),
          ...(completion.effort
            ? { reasoning: { effort: completion.effort } }
            : {}),
          ...(definitions.length > 0
            ? {
                tools: definitions,
                include: ["reasoning.encrypted_content"],
              }
            : {}),
        });

        const response = await readOpenAiStream(stream, events);
        if (!response.usage) {
          throw new Error("OpenAI stream ended without usage");
        }
        addUsage(usage, {
          inputTokens: response.usage.input_tokens,
          outputTokens: response.usage.output_tokens,
        });

        // Incomplete replies, including a max_tokens cutoff mid-call, end the
        // turn. Only completed function calls continue.
        if (response.status !== "completed") {
          return usage;
        }

        const calls = response.output.filter(
          (item): item is ResponseFunctionToolCall =>
            item.type === "function_call",
        );
        if (
          calls.length === 0 ||
          calls.some((call) => call.status && call.status !== "completed")
        ) {
          return usage;
        }

        const results = await Promise.all(
          calls.map(async (call) => {
            const result = await run(registry, call.name, call.arguments);
            events.tool(result);
            return { call, result };
          }),
        );

        for (const item of response.output) {
          if (
            item.type === "message" ||
            item.type === "reasoning" ||
            item.type === "function_call"
          ) {
            input.push(item);
          }
        }
        for (const { call, result } of results) {
          input.push({
            type: "function_call_output",
            call_id: call.call_id,
            output: result.result,
          });
        }
      }

      return usage;
    },
  };
}

function emptyUsage(): Usage {
  return { inputTokens: 0, outputTokens: 0 };
}

function addUsage(total: Usage, next: Usage): void {
  total.inputTokens += next.inputTokens;
  total.outputTokens += next.outputTokens;
}

function anthropicTools(registry: readonly Tool[]): AnthropicTool[] {
  return registry.map((definition) => ({
    name: definition.name,
    description: definition.description,
    input_schema: jsonSchema(definition),
  }));
}

function openaiTools(registry: readonly Tool[]): FunctionTool[] {
  return registry.map((definition) => ({
    type: "function",
    name: definition.name,
    description: definition.description,
    parameters: jsonSchema(definition),
    strict: true,
  }));
}

async function readOpenAiStream(
  stream: AsyncIterable<OpenAI.Responses.ResponseStreamEvent>,
  events: StreamEvents,
): Promise<Response> {
  let response: Response | undefined;

  for await (const event of stream) {
    if (event.type === "response.output_text.delta") {
      events.text(event.delta);
    } else if (
      event.type === "response.completed" ||
      event.type === "response.incomplete"
    ) {
      response = event.response;
    } else if (event.type === "response.failed") {
      throw new Error(
        event.response.error?.message ?? "OpenAI response failed",
      );
    } else if (event.type === "error") {
      throw new Error(event.message);
    }
  }

  if (!response) {
    throw new Error("OpenAI stream ended without usage");
  }
  return response;
}
