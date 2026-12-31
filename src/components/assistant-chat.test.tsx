import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { AssistantChat } from "@/components/assistant-chat";

test("AssistantChat waits for a browser conversation id", () => {
  const markup = renderToStaticMarkup(<AssistantChat />);

  expect(markup).toBe("");
});
