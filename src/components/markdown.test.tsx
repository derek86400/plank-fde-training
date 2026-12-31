import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { Markdown } from "@/components/markdown";

test("Markdown renders emphasis and a highlighted code block with copy", () => {
  const markup = renderToStaticMarkup(
    <Markdown
      source={"The product is **7006652**.\n\n```js\nconsole.log(1)\n```"}
    />,
  );

  expect(markup).toContain("<strong>7006652</strong>");
  expect(markup).toContain("<pre");
  expect(markup).toContain("hljs");
  expect(markup).toContain("console");
  expect(markup).toContain(">Copy<");
});
