import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { CodeBlock } from "@/components/code-block";

test("CodeBlock renders a pre and a copy button", () => {
  const markup = renderToStaticMarkup(
    <CodeBlock>
      <code>console.log(1)</code>
    </CodeBlock>,
  );

  expect(markup).toContain("<pre");
  expect(markup).toContain("console.log(1)");
  expect(markup).toContain(">Copy<");
});
