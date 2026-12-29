import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { RequestFilterLinks } from "@/components/request-filter-links";

function activeHrefs(markup: string): string[] {
  return [...markup.matchAll(/<a [^>]*>/g)]
    .map((match) => match[0])
    .filter((tag) => tag.includes('aria-current="page"'))
    .map((tag) =>
      (/href="([^"]+)"/.exec(tag)?.[1] ?? "").replaceAll("&amp;", "&"),
    );
}

test("with no filters, both All links are active and every option is linked", () => {
  const markup = renderToStaticMarkup(<RequestFilterLinks filters={{}} />);

  expect(activeHrefs(markup)).toEqual(["/requests", "/requests"]);
  for (const href of [
    "/requests?team=operations",
    "/requests?team=support",
    "/requests?team=finance",
    "/requests?status=open",
    "/requests?status=in_progress",
    "/requests?status=done",
  ]) {
    expect(markup).toContain(`href="${href}"`);
  }
});

test("links keep the other filter and highlight the active ones", () => {
  const markup = renderToStaticMarkup(
    <RequestFilterLinks filters={{ team: "support", status: "done" }} />,
  ).replaceAll("&amp;", "&");

  expect(activeHrefs(markup)).toEqual([
    "/requests?team=support&status=done",
    "/requests?team=support&status=done",
  ]);
  expect(markup).toContain('href="/requests?status=done"');
  expect(markup).toContain('href="/requests?team=finance&status=done"');
  expect(markup).toContain('href="/requests?team=support"');
  expect(markup).toContain('href="/requests?team=support&status=open"');
});
