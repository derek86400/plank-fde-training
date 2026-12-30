import { lookup } from "node:dns/promises";
import { afterEach, expect, test, vi } from "vitest";

import { readPage, searchWeb } from "@/lib/web";

vi.mock("node:dns/promises", () => ({
  lookup: vi.fn(),
}));

const lookupMock = vi.mocked(lookup);

afterEach(() => {
  lookupMock.mockReset();
});

function htmlResponse(body: string, status = 200, headers?: HeadersInit) {
  return new Response(body, {
    status,
    headers: { "content-type": "text/html; charset=utf-8", ...headers },
  });
}

test("refuses non-http schemes, localhost, and .internal names", async () => {
  const fetchMock = vi.fn();

  await expect(
    readPage("file:///etc/hosts", { fetch: fetchMock }),
  ).rejects.toThrow(/http and https/);
  await expect(
    readPage("http://localhost/admin", { fetch: fetchMock }),
  ).rejects.toThrow(/Local and internal/);
  await expect(
    readPage("https://metadata.internal/", { fetch: fetchMock }),
  ).rejects.toThrow(/Local and internal/);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("refuses private, shared, and link-local addresses", async () => {
  const fetchMock = vi.fn();

  await expect(
    readPage("http://127.0.0.1/", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  await expect(
    readPage("http://10.0.0.8/", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  await expect(
    readPage("http://100.64.0.1/", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  await expect(
    readPage("http://169.254.169.254/", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  await expect(
    readPage("http://192.168.1.20/", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("refuses a hostname that resolves to a private address", async () => {
  lookupMock.mockResolvedValue([
    { address: "10.1.2.3", family: 4 },
  ] as unknown as Awaited<ReturnType<typeof lookup>>);
  const fetchMock = vi.fn();

  await expect(
    readPage("https://intranet.example/", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  expect(fetchMock).not.toHaveBeenCalled();
});

test("rechecks each redirect hop and refuses a private destination", async () => {
  const fetchMock = vi.fn().mockResolvedValueOnce(
    new Response(null, {
      status: 302,
      headers: { location: "http://169.254.169.254/latest/meta-data" },
    }),
  );

  await expect(
    readPage("http://8.8.8.8/start", { fetch: fetchMock }),
  ).rejects.toThrow(/not a public/);
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

test("reads at most 512 KB and keeps block boundaries as line breaks", async () => {
  const prefix = `<html><head><style>secret{}</style><script>hidden()</script></head><body><p>Hello</p><p>World</p>`;
  const body = `${prefix}${"a".repeat(512 * 1024)}SECRET_AFTER_CAP</body></html>`;
  const fetchMock = vi.fn().mockResolvedValue(htmlResponse(body));

  const page = await readPage("http://1.1.1.1/doc", { fetch: fetchMock });

  expect(page.text.startsWith("Hello\nWorld")).toBe(true);
  expect(page.text).not.toContain("secret");
  expect(page.text).not.toContain("hidden");
  expect(page.text).not.toContain("SECRET_AFTER_CAP");
  expect(page.text.length).toBeLessThanOrEqual(8_000);
});

test("sends the Brave Search request with the subscription token", async () => {
  const fetchMock = vi.fn().mockResolvedValue(
    Response.json({
      web: {
        results: [
          {
            title: "Documentation",
            url: "https://example.com/doc",
            description: "A result.",
          },
        ],
      },
    }),
  );

  await expect(
    searchWeb("a & b", "test-brave-key", { fetch: fetchMock }),
  ).resolves.toEqual([
    {
      title: "Documentation",
      url: "https://example.com/doc",
      snippet: "A result.",
    },
  ]);

  expect(fetchMock).toHaveBeenCalledTimes(1);
  const [url, options] = fetchMock.mock.calls[0] as [URL, RequestInit];
  expect(String(url)).toBe(
    "https://api.search.brave.com/res/v1/web/search?q=a+%26+b&count=5&result_filter=web&text_decorations=false",
  );
  expect(options.headers).toMatchObject({
    accept: "application/json",
    "X-Subscription-Token": "test-brave-key",
  });
});
