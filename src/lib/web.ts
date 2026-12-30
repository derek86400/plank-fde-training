// Public page reads and Brave Search. Private and local addresses are refused.

import { lookup } from "node:dns/promises";
import { isIP } from "node:net";

const MAX_PAGE_BYTES = 512 * 1024;
const MAX_PAGE_CHARS = 8_000;
const MAX_REDIRECTS = 5;
const FETCH_TIMEOUT_MS = 10_000;

export type WebOptions = {
  fetch?: typeof fetch;
};

export type Page = {
  url: string;
  text: string;
};

export type SearchResult = {
  title: string;
  url: string;
  snippet: string;
};

export async function readPage(
  input: string,
  options: WebOptions = {},
): Promise<Page> {
  const fetchImpl = options.fetch ?? fetch;
  let url = parsePublicUrl(input);

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    await assertPublicHost(url);
    const response = await fetchImpl(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      headers: { accept: "text/html, text/plain, text/markdown" },
    });

    if (isRedirect(response.status)) {
      const location = response.headers.get("location");
      await response.body?.cancel();
      if (!location) {
        throw new Error("The page redirected without a Location header.");
      }
      url = parsePublicUrl(new URL(location, url).href);
      continue;
    }

    if (!response.ok) {
      await response.body?.cancel();
      throw new Error(`The page returned HTTP ${response.status}.`);
    }

    const raw = await readCappedBody(response);
    const mime = response.headers
      .get("content-type")
      ?.split(";")[0]
      ?.trim()
      .toLowerCase();
    const text = (
      mime === "text/html" || mime === undefined ? extractText(raw) : raw.trim()
    ).slice(0, MAX_PAGE_CHARS);

    if (!text) {
      throw new Error("No readable text was found on that page.");
    }

    return { url: url.href, text };
  }

  throw new Error("The page redirected too many times.");
}

export async function searchWeb(
  query: string,
  key: string,
  options: WebOptions = {},
): Promise<SearchResult[]> {
  const fetchImpl = options.fetch ?? fetch;
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.search = new URLSearchParams({
    q: query,
    count: "5",
    result_filter: "web",
    text_decorations: "false",
  }).toString();

  const response = await fetchImpl(url, {
    headers: {
      accept: "application/json",
      "X-Subscription-Token": key,
    },
    redirect: "error",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!response.ok) {
    await response.body?.cancel();
    throw new Error(`Brave Search returned HTTP ${response.status}.`);
  }

  const payload = (await response.json()) as {
    web?: {
      results?: { title?: string; url?: string; description?: string }[];
    };
  };
  const results = payload.web?.results ?? [];

  return results.slice(0, 5).flatMap((result) => {
    if (!result.title || !result.url) {
      return [];
    }
    return [
      {
        title: result.title,
        url: result.url,
        snippet: result.description ?? "",
      },
    ];
  });
}

function parsePublicUrl(input: string): URL {
  let url: URL;
  try {
    url = new URL(input);
  } catch {
    throw new Error("Provide an absolute http or https URL.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("Only http and https URLs can be read.");
  }
  if (url.username || url.password) {
    throw new Error("URLs with credentials cannot be read.");
  }

  const host = url.hostname.replace(/\.$/, "").toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".localhost") ||
    host.endsWith(".internal")
  ) {
    throw new Error("Local and internal addresses cannot be read.");
  }

  return url;
}

async function assertPublicHost(url: URL): Promise<void> {
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const addresses = isIP(host)
    ? [host]
    : (await lookup(host, { all: true })).map((entry) => entry.address);

  if (addresses.length === 0 || addresses.some(isBlockedAddress)) {
    throw new Error("That address is not a public internet host.");
  }
}

function isBlockedAddress(address: string): boolean {
  const ip = address.toLowerCase();
  if (ip.startsWith("::ffff:")) {
    return isBlockedAddress(ip.slice(7));
  }

  if (isIP(ip) === 4) {
    const [a, b] = ip.split(".").map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      a >= 224
    );
  }

  if (isIP(ip) === 6) {
    return (
      ip === "::" ||
      ip === "::1" ||
      ip.startsWith("fc") ||
      ip.startsWith("fd") ||
      ip.startsWith("fe8") ||
      ip.startsWith("fe9") ||
      ip.startsWith("fea") ||
      ip.startsWith("feb")
    );
  }

  return true;
}

function isRedirect(status: number): boolean {
  return [301, 302, 303, 307, 308].includes(status);
}

async function readCappedBody(response: Response): Promise<string> {
  if (!response.body) {
    return "";
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;

  while (bytes < MAX_PAGE_BYTES) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    const remaining = MAX_PAGE_BYTES - bytes;
    chunks.push(
      value.byteLength > remaining ? value.slice(0, remaining) : value,
    );
    bytes += Math.min(value.byteLength, remaining);
  }

  await reader.cancel();
  return new TextDecoder().decode(concat(chunks));
}

function concat(chunks: Uint8Array[]): Uint8Array {
  const bytes = new Uint8Array(
    chunks.reduce((sum, chunk) => sum + chunk.length, 0),
  );
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  return bytes;
}

function extractText(html: string): string {
  return html
    .replace(/<(script|style|noscript|template)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(
      /<\/(p|div|h[1-6]|li|tr|section|article|header|footer|br)\s*>/gi,
      "\n",
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/[ \t]*\n[ \t]*/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}
