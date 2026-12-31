import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { Chat } from "@/components/chat";

test("Chat starts ready with a composer and no Stop button", () => {
  const markup = renderToStaticMarkup(<Chat id="chat-1" />);

  expect(markup).toContain("Ask WorkBot");
  expect(markup).toContain("<textarea");
  expect(markup).toContain(">Send<");
  expect(markup).not.toContain(">Stop<");
  expect(markup).not.toContain("Waiting for a reply");
});
