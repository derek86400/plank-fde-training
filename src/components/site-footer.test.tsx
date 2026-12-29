import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";

import { SiteFooter } from "@/components/site-footer";

test("SiteFooter links to admin settings", () => {
  const markup = renderToStaticMarkup(<SiteFooter />);

  expect(markup).toContain("WorkBot is in development.");
  expect(markup).toContain('href="/admin/settings"');
  expect(markup).toContain("Settings");
});
