import { afterEach, expect, test, vi } from "vitest";

import { getChatProvider } from "@/lib/config";

import { POST } from "./route";

afterEach(() => {
  vi.unstubAllEnvs();
});

test("the small model calls the calculator on a live multiplication", async () => {
  vi.stubEnv(
    "CHAT_MODEL",
    getChatProvider() === "openai" ? "gpt-5.4-mini" : "claude-haiku-5-5",
  );

  const response = await POST(
    new Request("http://localhost/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: "chat-live-1",
        messages: [
          {
            id: "m1",
            role: "user",
            parts: [{ type: "text", text: "What is 1234 * 5678?" }],
          },
        ],
      }),
    }),
  );
  const body = await response.text();
  const events = streamEvents(body);

  expect(response.status).toBe(200);
  expect(events).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        type: "tool-input-available",
        toolName: "calculator",
      }),
    ]),
  );
  expect(body.replace(/,/g, "")).toContain("7006652");
});

function streamEvents(body: string): unknown[] {
  return body
    .split("\n")
    .filter((line) => line.startsWith("data: ") && line !== "data: [DONE]")
    .map((line) => JSON.parse(line.slice("data: ".length)) as unknown);
}
