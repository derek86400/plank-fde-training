import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { SiteHeader } from "@/components/site-header";

test("SiteHeader links WorkBot home, chat, requests, policies, and admin", () => {
  const markup = renderToStaticMarkup(<SiteHeader />);

  expect(markup).toContain("WorkBot");
  expect(markup).toContain('href="/"');
  expect(markup).toContain('href="/chat"');
  expect(markup).toContain('href="/requests"');
  expect(markup).toContain('href="/policies"');
  expect(markup).toContain('href="/admin"');
});
