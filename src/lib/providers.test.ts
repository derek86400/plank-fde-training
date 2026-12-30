import type {
  Message,
  RawMessageStreamEvent,
  Usage as AnthropicUsage,
} from "@anthropic-ai/sdk/resources/messages";
import type {
  Response,
  ResponseStreamEvent,
} from "openai/resources/responses/responses";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import {
  ANTHROPIC_MODELS,
  OPENAI_MODELS,
  anthropic,
  defaultModel,
  openai,
  type ToolCall,
} from "@/lib/providers";
import { tool, tools } from "@/lib/tools";
import * as z from "zod";

type CapturedRequest = {
  url: string;
  body: Record<string, unknown>;
};

beforeEach(() => {
  vi.stubEnv("ANTHROPIC_API_KEY", "test-anthropic-key");
  vi.stubEnv("OPENAI_API_KEY", "test-openai-key");
});

afterEach(() => {
  vi.unstubAllEnvs();
});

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

test("choosing a provider does not require an API key", () => {
  expect(anthropic().name).toBe("anthropic");
  expect(anthropic().models).toBe(ANTHROPIC_MODELS);
  expect(openai().name).toBe("openai");
  expect(openai().models).toBe(OPENAI_MODELS);
});

test("anthropic streams text deltas in order and reads usage from the final event", async () => {
  const events: RawMessageStreamEvent[] = [
    {
      type: "message_start",
      message: anthropicMessage({
        input_tokens: 3,
        output_tokens: 1,
      }),
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "", citations: null },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: "Hel" },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text: "lo" },
    },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: {
        container: null,
        stop_details: null,
        stop_reason: "end_turn",
        stop_sequence: null,
      },
      usage: {
        cache_creation_input_tokens: null,
        cache_read_input_tokens: null,
        input_tokens: 12,
        output_tokens: 4,
        output_tokens_details: null,
        server_tool_use: null,
      },
    },
    { type: "message_stop" },
  ];

  const { fetch, requests } = fakeFetch(events);
  const deltas: string[] = [];
  const usage = await anthropic({ fetch }).stream(
    {
      model: "claude-haiku-5-5",
      system: "Answer in one word.",
      messages: [
        { role: "user", content: "What color is a clear daytime sky?" },
      ],
      maxTokens: 32,
      effort: "low",
    },
    {
      text(text) {
        deltas.push(text);
      },
      tool() {},
    },
  );

  expect(deltas).toEqual(["Hel", "lo"]);
  expect(usage).toEqual({ inputTokens: 12, outputTokens: 4 });
  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toContain("/v1/messages");
  expect(requests[0]?.body).toMatchObject({
    model: "claude-haiku-5-5",
    max_tokens: 32,
    system: "Answer in one word.",
    stream: true,
    messages: [{ role: "user", content: "What color is a clear daytime sky?" }],
    output_config: { effort: "low" },
  });
});

test("openai streams text deltas in order and reads usage from the final event", async () => {
  const events: ResponseStreamEvent[] = [
    {
      type: "response.output_text.delta",
      content_index: 0,
      delta: "Hel",
      item_id: "msg_1",
      logprobs: [],
      output_index: 0,
      sequence_number: 1,
    },
    {
      type: "response.output_text.delta",
      content_index: 0,
      delta: "lo",
      item_id: "msg_1",
      logprobs: [],
      output_index: 0,
      sequence_number: 2,
    },
    {
      type: "response.completed",
      sequence_number: 3,
      response: openaiResponse({
        input_tokens: 9,
        output_tokens: 6,
      }),
    },
  ];

  const { fetch, requests } = fakeFetch(events);
  const deltas: string[] = [];
  const usage = await openai({ fetch }).stream(
    {
      model: "gpt-5.4-mini",
      system: "Answer in one word.",
      messages: [
        { role: "user", content: "What color is a clear daytime sky?" },
      ],
      maxTokens: 32,
      temperature: 0,
      effort: "low",
    },
    {
      text(text) {
        deltas.push(text);
      },
      tool() {},
    },
  );

  expect(deltas).toEqual(["Hel", "lo"]);
  expect(usage).toEqual({ inputTokens: 9, outputTokens: 6 });
  expect(requests).toHaveLength(1);
  expect(requests[0]?.url).toContain("/responses");
  expect(requests[0]?.body).toMatchObject({
    model: "gpt-5.4-mini",
    instructions: "Answer in one word.",
    max_output_tokens: 32,
    stream: true,
    temperature: 0,
    reasoning: { effort: "low" },
    input: [{ role: "user", content: "What color is a clear daytime sky?" }],
  });
});

test("anthropic runs a tool call round trip and sends the exact tool_result back", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { fetch, requests } = fakeFetch([
    anthropicToolUseEvents("tool_use", '{"expression":"1234 * 5678"}'),
    anthropicTextEvents("7006652", { input_tokens: 20, output_tokens: 1 }),
  ]);
  const deltas: string[] = [];
  const calls: ToolCall[] = [];

  const usage = await anthropic({ fetch }).stream(
    {
      model: "claude-haiku-5-5",
      system: "Use tools.",
      messages: [{ role: "user", content: "What is 1234 * 5678?" }],
      maxTokens: 64,
      tools: tools(),
    },
    {
      text(text) {
        deltas.push(text);
      },
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(calls).toEqual([
    {
      name: "calculator",
      input: { expression: "1234 * 5678" },
      result: "7006652",
      failed: false,
    },
  ]);
  expect(deltas).toEqual(["7006652"]);
  expect(usage).toEqual({ inputTokens: 32, outputTokens: 5 });
  expect(requests).toHaveLength(2);
  expect(requests[1]?.body.messages).toEqual([
    { role: "user", content: "What is 1234 * 5678?" },
    {
      role: "assistant",
      content: [
        {
          type: "tool_use",
          id: "toolu_1",
          name: "calculator",
          caller: { type: "direct" },
          input: { expression: "1234 * 5678" },
        },
      ],
    },
    {
      role: "user",
      content: [
        {
          type: "tool_result",
          tool_use_id: "toolu_1",
          content: "7006652",
          is_error: false,
        },
      ],
    },
  ]);
});

test("anthropic runs nothing when max_tokens cuts a reply off inside a tool call", async () => {
  const execute = vi.fn(() => "should not run");
  const { fetch, requests } = fakeFetch(
    anthropicToolUseEvents("max_tokens", '{"expression":"1234 *'),
  );
  const calls: ToolCall[] = [];

  const usage = await anthropic({ fetch }).stream(
    {
      model: "claude-haiku-5-5",
      system: "Use tools.",
      messages: [{ role: "user", content: "What is 1234 * 5678?" }],
      maxTokens: 8,
      tools: [spyCalculator(execute)],
    },
    {
      text() {},
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(execute).not.toHaveBeenCalled();
  expect(calls).toEqual([]);
  expect(usage).toEqual({ inputTokens: 12, outputTokens: 4 });
  expect(requests).toHaveLength(1);
});

test("anthropic stops after 8 tool rounds", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { fetch, requests } = fakeFetch(
    anthropicToolUseEvents("tool_use", '{"expression":"1+1"}'),
  );
  const calls: ToolCall[] = [];

  await anthropic({ fetch }).stream(
    {
      model: "claude-haiku-5-5",
      system: "Use tools.",
      messages: [{ role: "user", content: "Keep calculating." }],
      maxTokens: 64,
      tools: tools(),
    },
    {
      text() {},
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(requests).toHaveLength(8);
  expect(calls).toHaveLength(8);
});

test("openai runs a tool call round trip and sends the exact function_call_output back", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { fetch, requests } = fakeFetch([
    openaiFunctionCallEvents("completed", '{"expression":"1234 * 5678"}'),
    [
      {
        type: "response.output_text.delta",
        content_index: 0,
        delta: "7006652",
        item_id: "msg_2",
        logprobs: [],
        output_index: 0,
        sequence_number: 1,
      },
      {
        type: "response.completed",
        sequence_number: 2,
        response: openaiResponse(
          { input_tokens: 20, output_tokens: 1 },
          { output_text: "7006652" },
        ),
      },
    ],
  ]);
  const deltas: string[] = [];
  const calls: ToolCall[] = [];

  const usage = await openai({ fetch }).stream(
    {
      model: "gpt-5.4-mini",
      system: "Use tools.",
      messages: [{ role: "user", content: "What is 1234 * 5678?" }],
      maxTokens: 64,
      tools: tools(),
    },
    {
      text(text) {
        deltas.push(text);
      },
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(calls).toEqual([
    {
      name: "calculator",
      input: { expression: "1234 * 5678" },
      result: "7006652",
      failed: false,
    },
  ]);
  expect(deltas).toEqual(["7006652"]);
  expect(usage).toEqual({ inputTokens: 29, outputTokens: 7 });
  expect(requests).toHaveLength(2);
  expect(requests[1]?.body.input).toEqual([
    { role: "user", content: "What is 1234 * 5678?" },
    {
      type: "reasoning",
      id: "rs_1",
      summary: [],
      encrypted_content: "enc_1",
      status: "completed",
    },
    {
      type: "function_call",
      id: "fc_1",
      call_id: "call_1",
      name: "calculator",
      arguments: '{"expression":"1234 * 5678"}',
      status: "completed",
    },
    {
      type: "function_call_output",
      call_id: "call_1",
      output: "7006652",
    },
  ]);
});

test("openai runs nothing when a reply is cut off inside a tool call", async () => {
  const execute = vi.fn(() => "should not run");
  const { fetch, requests } = fakeFetch(
    openaiFunctionCallEvents("incomplete", '{"expression":"1234 *'),
  );
  const calls: ToolCall[] = [];

  const usage = await openai({ fetch }).stream(
    {
      model: "gpt-5.4-mini",
      system: "Use tools.",
      messages: [{ role: "user", content: "What is 1234 * 5678?" }],
      maxTokens: 8,
      tools: [spyCalculator(execute)],
    },
    {
      text() {},
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(execute).not.toHaveBeenCalled();
  expect(calls).toEqual([]);
  expect(usage).toEqual({ inputTokens: 9, outputTokens: 6 });
  expect(requests).toHaveLength(1);
});

test("openai stops after 8 tool rounds", async () => {
  vi.stubEnv("BRAVE_SEARCH_KEY", "");
  const { fetch, requests } = fakeFetch(
    openaiFunctionCallEvents("completed", '{"expression":"1+1"}'),
  );
  const calls: ToolCall[] = [];

  await openai({ fetch }).stream(
    {
      model: "gpt-5.4-mini",
      system: "Use tools.",
      messages: [{ role: "user", content: "Keep calculating." }],
      maxTokens: 64,
      tools: tools(),
    },
    {
      text() {},
      tool(call) {
        calls.push(call);
      },
    },
  );

  expect(requests).toHaveLength(8);
  expect(calls).toHaveLength(8);
});

function fakeFetch(events: unknown[]) {
  const requests: CapturedRequest[] = [];
  const rounds = Array.isArray(events[0])
    ? (events as Array<Array<{ type: string }>>)
    : [events as Array<{ type: string }>];

  const fetchImpl: typeof fetch = async (input, init) => {
    const round = rounds[Math.min(requests.length, rounds.length - 1)] ?? [];
    requests.push({
      url: requestUrl(input),
      body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
    });

    return new Response(sseStream(round), {
      status: 200,
      headers: { "content-type": "text/event-stream" },
    });
  };

  return { fetch: fetchImpl, requests };
}

function sseStream(events: Array<{ type: string }>): string {
  return `${events
    .map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}`)
    .join("\n\n")}\n\n`;
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") {
    return input;
  }
  if (input instanceof URL) {
    return input.href;
  }
  return input.url;
}

function anthropicMessage(usage: {
  input_tokens: number;
  output_tokens: number;
}): Message {
  return {
    id: "msg_1",
    container: null,
    content: [],
    diagnostics: null,
    model: "claude-haiku-5-5",
    role: "assistant",
    stop_details: null,
    stop_reason: null,
    stop_sequence: null,
    type: "message",
    usage: anthropicUsage(usage),
  };
}

function anthropicUsage(usage: {
  input_tokens: number;
  output_tokens: number;
}): AnthropicUsage {
  return {
    cache_creation: null,
    cache_creation_input_tokens: null,
    cache_read_input_tokens: null,
    inference_geo: null,
    input_tokens: usage.input_tokens,
    output_tokens: usage.output_tokens,
    output_tokens_details: null,
    server_tool_use: null,
    service_tier: null,
    speed: null,
  };
}

function openaiResponse(
  usage: {
    input_tokens: number;
    output_tokens: number;
  },
  overrides: Partial<Response> = {},
): Response {
  return {
    id: "resp_1",
    access_programs: { cyber: "standard" },
    output_text: "Hello",
    created_at: 1,
    error: null,
    incomplete_details: null,
    instructions: "Answer in one word.",
    metadata: null,
    model: "gpt-5.4-mini",
    object: "response",
    output: [],
    parallel_tool_calls: false,
    temperature: 0,
    tool_choice: "auto",
    tools: [],
    top_p: 1,
    status: "completed",
    usage: {
      input_tokens: usage.input_tokens,
      input_tokens_details: { cache_write_tokens: 0, cached_tokens: 0 },
      output_tokens: usage.output_tokens,
      output_tokens_details: { reasoning_tokens: 0 },
      total_tokens: usage.input_tokens + usage.output_tokens,
    },
    ...overrides,
  };
}

function anthropicTextEvents(
  text: string,
  usage: { input_tokens: number; output_tokens: number },
): RawMessageStreamEvent[] {
  return [
    {
      type: "message_start",
      message: anthropicMessage({
        input_tokens: 3,
        output_tokens: 1,
      }),
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: { type: "text", text: "", citations: null },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "text_delta", text },
    },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: {
        container: null,
        stop_details: null,
        stop_reason: "end_turn",
        stop_sequence: null,
      },
      usage: {
        cache_creation_input_tokens: null,
        cache_read_input_tokens: null,
        input_tokens: usage.input_tokens,
        output_tokens: usage.output_tokens,
        output_tokens_details: null,
        server_tool_use: null,
      },
    },
    { type: "message_stop" },
  ];
}

function anthropicToolUseEvents(
  stopReason: "tool_use" | "max_tokens",
  partialJson: string,
): RawMessageStreamEvent[] {
  return [
    {
      type: "message_start",
      message: anthropicMessage({
        input_tokens: 3,
        output_tokens: 1,
      }),
    },
    {
      type: "content_block_start",
      index: 0,
      content_block: {
        type: "tool_use",
        id: "toolu_1",
        name: "calculator",
        input: {},
        caller: { type: "direct" },
      },
    },
    {
      type: "content_block_delta",
      index: 0,
      delta: { type: "input_json_delta", partial_json: partialJson },
    },
    { type: "content_block_stop", index: 0 },
    {
      type: "message_delta",
      delta: {
        container: null,
        stop_details: null,
        stop_reason: stopReason,
        stop_sequence: null,
      },
      usage: {
        cache_creation_input_tokens: null,
        cache_read_input_tokens: null,
        input_tokens: 12,
        output_tokens: 4,
        output_tokens_details: null,
        server_tool_use: null,
      },
    },
    { type: "message_stop" },
  ];
}

function openaiFunctionCallEvents(
  status: "completed" | "incomplete",
  args: string,
): ResponseStreamEvent[] {
  const call = {
    type: "function_call" as const,
    id: "fc_1",
    call_id: "call_1",
    name: "calculator",
    arguments: args,
    status:
      status === "completed" ? ("completed" as const) : ("incomplete" as const),
  };
  const reasoning = {
    type: "reasoning" as const,
    id: "rs_1",
    summary: [],
    encrypted_content: "enc_1",
    status:
      status === "completed" ? ("completed" as const) : ("incomplete" as const),
  };

  return [
    {
      type:
        status === "completed" ? "response.completed" : "response.incomplete",
      sequence_number: 1,
      response: openaiResponse(
        { input_tokens: 9, output_tokens: 6 },
        {
          status,
          incomplete_details:
            status === "incomplete" ? { reason: "max_output_tokens" } : null,
          output: [reasoning, call],
          output_text: "",
        },
      ),
    },
  ];
}

function spyCalculator(execute: () => string) {
  return tool({
    name: "calculator",
    description: "Call it for any calculation.",
    input: z.object({
      expression: z.string().min(1),
    }),
    run: execute,
  });
}
