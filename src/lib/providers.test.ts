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
} from "@/lib/providers";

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

function fakeFetch(events: Array<{ type: string }>) {
  const requests: CapturedRequest[] = [];

  const fetchImpl: typeof fetch = async (input, init) => {
    requests.push({
      url: requestUrl(input),
      body: JSON.parse(String(init?.body ?? "{}")) as Record<string, unknown>,
    });

    return new Response(sseStream(events), {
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

function openaiResponse(usage: {
  input_tokens: number;
  output_tokens: number;
}): Response {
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
  };
}
