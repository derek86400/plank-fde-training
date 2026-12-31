import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, expect, test, vi } from "vitest";

import { AdminNav } from "@/components/admin-nav";

const { usePathname } = vi.hoisted(() => ({
  usePathname: vi.fn(() => "/admin"),
}));

vi.mock("next/navigation", () => ({
  usePathname,
}));

beforeEach(() => {
  usePathname.mockReturnValue("/admin");
});

test("AdminNav links to Overview, Assistant, and Settings", () => {
  const markup = renderToStaticMarkup(<AdminNav />);

  expect(markup).toContain("Overview");
  expect(markup).toContain("Assistant");
  expect(markup).toContain("Settings");
  expect(markup).toContain('href="/admin"');
  expect(markup).toContain('href="/admin/assistant"');
  expect(markup).toContain('href="/admin/settings"');
});

test("AdminNav highlights Overview on /admin", () => {
  const markup = renderToStaticMarkup(<AdminNav />);

  expect(markup).toMatch(
    /<a[^>]*aria-current="page"[^>]*href="\/admin">Overview<\/a>/,
  );
  expect(markup).toMatch(
    /<a(?![^>]*aria-current="page")[^>]*href="\/admin\/assistant">Assistant<\/a>/,
  );
  expect(markup).toMatch(
    /<a(?![^>]*aria-current="page")[^>]*href="\/admin\/settings">Settings<\/a>/,
  );
});

test("AdminNav highlights Assistant on /admin/assistant", () => {
  usePathname.mockReturnValue("/admin/assistant");
  const markup = renderToStaticMarkup(<AdminNav />);

  expect(markup).toMatch(
    /<a[^>]*aria-current="page"[^>]*href="\/admin\/assistant">Assistant<\/a>/,
  );
  expect(markup).toMatch(
    /<a(?![^>]*aria-current="page")[^>]*href="\/admin">Overview<\/a>/,
  );
});

test("AdminNav highlights Settings on /admin/settings", () => {
  usePathname.mockReturnValue("/admin/settings");
  const markup = renderToStaticMarkup(<AdminNav />);

  expect(markup).toMatch(
    /<a[^>]*aria-current="page"[^>]*href="\/admin\/settings">Settings<\/a>/,
  );
  expect(markup).toMatch(
    /<a(?![^>]*aria-current="page")[^>]*href="\/admin">Overview<\/a>/,
  );
});
