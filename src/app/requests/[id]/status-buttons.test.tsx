import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";

import { StatusButtons } from "./status-buttons";

vi.mock("./actions", () => ({
  changeStatus: async () => {},
}));

test("StatusButtons shows one button for each status other than the current one", () => {
  const markup = renderToStaticMarkup(
    <StatusButtons id="request-1" current="in_progress" />,
  );

  expect(markup).toContain('value="open"');
  expect(markup).toContain('value="done"');
  expect(markup).not.toContain('value="in_progress"');
  expect(markup.match(/<button/g)).toHaveLength(2);
});
