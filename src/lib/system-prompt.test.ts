import { expect, test } from "vitest";

import { SYSTEM_PROMPT } from "@/lib/system-prompt";

test("the system prompt is reviewable prose under 200 words", () => {
  const words = SYSTEM_PROMPT.trim().split(/\s+/);

  expect(words.length).toBeLessThan(200);
  expect(SYSTEM_PROMPT.startsWith("Who WorkBot is")).toBe(true);
  expect(SYSTEM_PROMPT).toContain("Sources");
  expect(SYSTEM_PROMPT).toContain("Safety");
  expect(SYSTEM_PROMPT).toContain("Style");
});
