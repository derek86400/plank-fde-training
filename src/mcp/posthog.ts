import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod";

const POSTHOG_HOST = "https://us.posthog.com";
const MAX_EVENTS = 100;
const MAX_EVENT_DEFINITIONS = 100;

export type PosthogFetch = (
  input: string,
  init?: RequestInit,
) => Promise<Pick<Response, "ok" | "status" | "json">>;

export interface PosthogApi {
  projectId: string;
  fetch: PosthogFetch;
}

type PosthogEvent = {
  id?: string;
  distinct_id?: string;
  event?: string;
  timestamp?: string;
  properties?: unknown;
  [key: string]: unknown;
};

type EventListResponse = {
  results?: PosthogEvent[];
};

type EventDefinition = {
  name?: string;
  [key: string]: unknown;
};

type EventDefinitionListResponse = {
  results?: EventDefinition[];
};

function textResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: typeof data === "string" ? data : JSON.stringify(data, null, 2),
      },
    ],
  };
}

function errorResult(message: string) {
  return {
    content: [{ type: "text" as const, text: message }],
    isError: true as const,
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseProperties(value: unknown): unknown {
  if (typeof value !== "string") {
    return value;
  }

  try {
    return JSON.parse(value) as unknown;
  } catch {
    return value;
  }
}

export function stripPosthogProperties(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(stripPosthogProperties);
  }

  if (!isRecord(value)) {
    return value;
  }

  const stripped: Record<string, unknown> = {};

  for (const [key, nested] of Object.entries(value)) {
    if (key.startsWith("$")) {
      continue;
    }

    stripped[key] =
      key === "properties"
        ? stripPosthogProperties(parseProperties(nested))
        : stripPosthogProperties(nested);
  }

  return stripped;
}

function projectUrl(projectId: string, path: string, params?: URLSearchParams) {
  const url = new URL(`/api/projects/${projectId}${path}`, POSTHOG_HOST);

  if (params && [...params.keys()].length > 0) {
    url.search = params.toString();
  }

  return url.toString();
}

function minutesAgo(minutes: number): string {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

async function getJson(api: PosthogApi, url: string): Promise<unknown> {
  const response = await api.fetch(url);

  if (!response.ok) {
    throw new Error(`PostHog request failed with status ${response.status}.`);
  }

  return response.json();
}

function eventList(data: unknown): PosthogEvent[] {
  if (!isRecord(data) || !Array.isArray(data.results)) {
    return [];
  }

  return data.results.filter(isRecord) as PosthogEvent[];
}

function eventDefinitionNames(data: unknown): string[] {
  if (!isRecord(data) || !Array.isArray(data.results)) {
    return [];
  }

  return data.results
    .filter(isRecord)
    .map((definition) => definition.name)
    .filter((name): name is string => typeof name === "string" && name !== "");
}

function sanitizeEvent(event: PosthogEvent) {
  const stripped = stripPosthogProperties(event);

  if (!isRecord(stripped)) {
    return stripped;
  }

  return {
    id: stripped.id,
    distinct_id: stripped.distinct_id,
    event: stripped.event,
    timestamp: stripped.timestamp,
    properties: stripped.properties ?? {},
  };
}

async function listEvents(
  api: PosthogApi,
  filters: {
    name?: string;
    visitor?: string;
    after?: string;
    before?: string;
    minutes?: number;
  },
) {
  const params = new URLSearchParams();
  params.set("limit", String(MAX_EVENTS));

  if (filters.name) {
    params.set("event", filters.name);
  }

  if (filters.visitor) {
    params.set("distinct_id", filters.visitor);
  }

  const after =
    filters.after ??
    (filters.minutes !== undefined ? minutesAgo(filters.minutes) : undefined);

  if (after) {
    params.set("after", after);
  }

  if (filters.before) {
    params.set("before", filters.before);
  }

  const data = (await getJson(
    api,
    projectUrl(api.projectId, "/events/", params),
  )) as EventListResponse;

  return eventList(data).map(sanitizeEvent);
}

export function posthogServer(api: PosthogApi): McpServer {
  const server = new McpServer({
    name: "workbot-posthog",
    version: "1.0.0",
  });

  server.registerTool(
    "get-events",
    {
      description:
        "List PostHog events filtered by name, visitor, and time window.",
      inputSchema: {
        name: z.string().min(1).optional(),
        visitor: z.string().min(1).optional(),
        after: z.string().min(1).optional(),
        before: z.string().min(1).optional(),
        minutes: z.number().positive().optional(),
      },
    },
    async (filters) => {
      try {
        return textResult(await listEvents(api, filters));
      } catch (error) {
        return errorResult(errorMessage(error));
      }
    },
  );

  server.registerTool(
    "get-event-definitions",
    {
      description: "List the event names PostHog has seen.",
    },
    async () => {
      try {
        const params = new URLSearchParams();
        params.set("limit", String(MAX_EVENT_DEFINITIONS));
        const data = (await getJson(
          api,
          projectUrl(api.projectId, "/event_definitions/", params),
        )) as EventDefinitionListResponse;

        return textResult(eventDefinitionNames(data));
      } catch (error) {
        return errorResult(errorMessage(error));
      }
    },
  );

  server.registerTool(
    "check-event-fired",
    {
      description:
        "Answer in one sentence whether an event was captured in the last N minutes.",
      inputSchema: {
        event: z.string().min(1),
        minutes: z.number().positive(),
      },
    },
    async ({ event, minutes }) => {
      try {
        const events = await listEvents(api, { name: event, minutes });
        const captured = events.length > 0;
        const window = minutes === 1 ? "1 minute" : `${minutes} minutes`;

        return textResult(
          captured
            ? `${event} was captured in the last ${window}.`
            : `${event} was not captured in the last ${window}.`,
        );
      } catch (error) {
        return errorResult(errorMessage(error));
      }
    },
  );

  return server;
}
