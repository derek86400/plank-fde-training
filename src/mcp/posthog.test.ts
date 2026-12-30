import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, expect, test, vi } from "vitest";

import { posthogServer, type PosthogApi } from "./posthog";

const PROJECT_ID = "857907";
const NOW = new Date("2026-12-30T17:30:00.000Z");

let client: Client;
let urls: string[];

function jsonResponse(body: unknown) {
  return {
    ok: true,
    status: 200,
    json: async () => body,
  };
}

function toolText(result: unknown): string {
  if (
    typeof result !== "object" ||
    result === null ||
    !("content" in result) ||
    !Array.isArray(result.content)
  ) {
    return "";
  }

  const first = result.content[0] as { text?: string } | undefined;
  return first?.text ?? "";
}

beforeEach(async () => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  urls = [];

  const api: PosthogApi = {
    projectId: PROJECT_ID,
    fetch: async (url) => {
      urls.push(url);

      if (url.includes("/event_definitions/")) {
        return jsonResponse({
          results: [
            {
              id: "def_1",
              name: "page_view",
              owner: { email: "hidden@example.com" },
            },
            { id: "def_2", name: "request_submitted" },
            { id: "def_3", name: "request_viewed" },
          ],
        });
      }

      const event = new URL(url).searchParams.get("event");

      if (event === "status_changed") {
        return jsonResponse({ results: [] });
      }

      return jsonResponse({
        results: [
          {
            id: "evt_1",
            distinct_id: "visitor-1",
            event: event ?? "request_submitted",
            timestamp: "2026-12-30T17:19:42.103Z",
            properties: {
              requestId: "req-1",
              team: "support",
              $ip: "127.0.0.1",
              $geoip_city_name: "Omaha",
            },
            person: { properties: { email: "hidden@example.com" } },
            $set: { plan: "pro" },
          },
        ],
      });
    },
  };

  const server = posthogServer(api);
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();
  client = new Client({ name: "workbot-test", version: "1.0.0" });
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);
});

afterEach(async () => {
  await client.close();
  vi.useRealTimers();
});

test("PostHog MCP tools build project URLs and return stripped shapes", async () => {
  const tools = await client.listTools();
  expect(tools.tools.map((tool) => tool.name).sort()).toEqual([
    "check-event-fired",
    "get-event-definitions",
    "get-events",
  ]);

  const eventsResult = await client.callTool({
    name: "get-events",
    arguments: {
      name: "request_submitted",
      visitor: "visitor-1",
      after: "2026-12-30T17:00:00.000Z",
      before: "2026-12-30T17:30:00.000Z",
    },
  });
  expect(urls).toEqual([
    "https://us.posthog.com/api/projects/857907/events/?limit=100&event=request_submitted&distinct_id=visitor-1&after=2026-12-30T17%3A00%3A00.000Z&before=2026-12-30T17%3A30%3A00.000Z",
  ]);
  expect(JSON.parse(toolText(eventsResult))).toEqual([
    {
      id: "evt_1",
      distinct_id: "visitor-1",
      event: "request_submitted",
      timestamp: "2026-12-30T17:19:42.103Z",
      properties: {
        requestId: "req-1",
        team: "support",
      },
    },
  ]);

  urls = [];
  const definitionsResult = await client.callTool({
    name: "get-event-definitions",
    arguments: {},
  });
  expect(urls).toEqual([
    "https://us.posthog.com/api/projects/857907/event_definitions/?limit=100",
  ]);
  expect(JSON.parse(toolText(definitionsResult))).toEqual([
    "page_view",
    "request_submitted",
    "request_viewed",
  ]);

  urls = [];
  const firedResult = await client.callTool({
    name: "check-event-fired",
    arguments: { event: "request_submitted", minutes: 10 },
  });
  expect(urls).toEqual([
    "https://us.posthog.com/api/projects/857907/events/?limit=100&event=request_submitted&after=2026-12-30T17%3A20%3A00.000Z",
  ]);
  expect(toolText(firedResult)).toBe(
    "request_submitted was captured in the last 10 minutes.",
  );

  urls = [];
  const missingResult = await client.callTool({
    name: "check-event-fired",
    arguments: { event: "status_changed", minutes: 10 },
  });
  expect(urls).toEqual([
    "https://us.posthog.com/api/projects/857907/events/?limit=100&event=status_changed&after=2026-12-30T17%3A20%3A00.000Z",
  ]);
  expect(toolText(missingResult)).toBe(
    "status_changed was not captured in the last 10 minutes.",
  );
});
