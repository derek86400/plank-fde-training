import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import type { ToolUIPart } from "ai";

import { ToolCall } from "@/components/tool-call";

test("ToolCall labels a running calculator and shows its input", () => {
  const part: ToolUIPart = {
    type: "tool-calculator",
    toolCallId: "call-1",
    state: "input-available",
    input: { expression: "1234 * 5678" },
  };
  const markup = renderToStaticMarkup(<ToolCall part={part} />);

  expect(markup).toContain("Calculating...");
  expect(markup).toContain("1234 * 5678");
  expect(markup).not.toContain("7006652");
  expect(markup).toContain("open");
});

test("ToolCall labels a finished calculator and shows its output", () => {
  const part: ToolUIPart = {
    type: "tool-calculator",
    toolCallId: "call-1",
    state: "output-available",
    input: { expression: "1234 * 5678" },
    output: "7006652",
  };
  const markup = renderToStaticMarkup(<ToolCall part={part} />);

  expect(markup).toContain("calculator finished");
  expect(markup).toContain("7006652");
});

test("ToolCall labels a failed tool and shows the error", () => {
  const part: ToolUIPart = {
    type: "tool-calculator",
    toolCallId: "call-1",
    state: "output-error",
    input: { expression: "1 / 0" },
    errorText: "Cannot divide by zero.",
  };
  const markup = renderToStaticMarkup(<ToolCall part={part} />);

  expect(markup).toContain("calculator failed");
  expect(markup).toContain("Cannot divide by zero.");
});
