import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { expect, test, vi } from "vitest";

import { POST } from "./route";
import { chatErrorResponseSchema } from "./types";

const usage = {
  inputTokens: {
    total: 3,
    noCache: 3,
    cacheRead: undefined,
    cacheWrite: undefined,
  },
  outputTokens: {
    total: 2,
    text: 2,
    reasoning: undefined,
  },
};

const { chatModel } = vi.hoisted(() => ({
  chatModel: vi.fn(),
}));

vi.mock("@/lib/chat", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/chat")>()),
  chatModel,
}));

const userMessage = {
  id: "m1",
  role: "user" as const,
  parts: [{ type: "text" as const, text: "Hello" }],
};

function chatRequest(body: unknown) {
  return new Request("http://localhost/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

function mockReply(text: string) {
  return new MockLanguageModelV4({
    doStream: async () => ({
      stream: simulateReadableStream({
        chunks: [
          { type: "text-start", id: "text-1" },
          { type: "text-delta", id: "text-1", delta: text },
          { type: "text-end", id: "text-1" },
          {
            type: "finish",
            finishReason: { unified: "stop", raw: undefined },
            logprobs: undefined,
            usage,
          },
        ],
      }),
    }),
  });
}

test("POST /api/chat streams a UI message stream", async () => {
  chatModel.mockReturnValue(mockReply("Hello from WorkBot"));

  const response = await POST(
    chatRequest({
      id: "chat-1",
      messages: [userMessage],
    }),
  );
  const body = await response.text();

  expect(response.status).toBe(200);
  expect(response.headers.get("x-vercel-ai-ui-message-stream")).toBe("v1");
  expect(body).toContain('"type":"start"');
  expect(body).toContain('"type":"text-start"');
  expect(body).toContain('"type":"text-delta"');
  expect(body).toContain("Hello from WorkBot");
  expect(body).toContain('"type":"text-end"');
  expect(body).toContain('"type":"finish"');
  expect(body).toContain("[DONE]");
});

test("POST /api/chat returns 400 when the body has no id", async () => {
  const response = await POST(chatRequest({ messages: [userMessage] }));
  const body = chatErrorResponseSchema.parse(await response.json());

  expect(response.status).toBe(400);
  expect(body.issues.length).toBeGreaterThan(0);
});

test("POST /api/chat returns 400 when a message has no parts", async () => {
  const response = await POST(
    chatRequest({
      id: "chat-1",
      messages: [{ id: "m1", role: "user" }],
    }),
  );
  const body = chatErrorResponseSchema.parse(await response.json());

  expect(response.status).toBe(400);
  expect(body.issues.length).toBeGreaterThan(0);
});
