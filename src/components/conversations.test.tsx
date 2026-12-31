import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { Conversations } from "@/components/conversations";

const conversations = [
  {
    id: "chat-1",
    title: "What is 1234 * 5678?",
    messages: [],
  },
  {
    id: "chat-2",
    title: "Refund limit",
    messages: [],
  },
];

test("Conversations shows a sidebar list, a phone select, and New chat", () => {
  const markup = renderToStaticMarkup(
    <Conversations
      conversations={conversations}
      activeId="chat-1"
      onSelect={() => {}}
      onNew={() => {}}
    />,
  );

  expect(markup).toContain("What is 1234 * 5678?");
  expect(markup).toContain("Refund limit");
  expect(markup).toContain("<select");
  expect(markup).toContain("New chat");
  expect(markup).toContain('aria-label="Conversations"');
});
