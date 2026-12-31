import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { UIMessage } from "ai";

import { Message } from "@/components/message";

test("Message shows a user message as a bubble", () => {
  const message: UIMessage = {
    id: "m1",
    role: "user",
    parts: [{ type: "text", text: "What is 1234 * 5678?" }],
  };
  const markup = renderToStaticMarkup(<Message message={message} />);

  expect(markup).toContain("What is 1234 * 5678?");
  expect(markup).toContain("bg-canary");
  expect(markup).toContain("rounded-2xl");
});

test("Message renders assistant text as Markdown and tool parts as ToolCall", () => {
  const message: UIMessage = {
    id: "m2",
    role: "assistant",
    parts: [
      {
        type: "tool-calculator",
        toolCallId: "call-1",
        state: "output-available",
        input: { expression: "1234 * 5678" },
        output: "7006652",
      },
      { type: "text", text: "The product is **7006652**." },
    ],
  };
  const markup = renderToStaticMarkup(<Message message={message} />);

  expect(markup).toContain("<details");
  expect(markup).toContain("calculator");
  expect(markup).toContain("7006652");
  expect(markup).toContain("<strong>7006652</strong>");
});
