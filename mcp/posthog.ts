import { existsSync } from "node:fs";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";

import { getPosthogPersonalKey, getPosthogProjectId } from "../src/lib/config";
import { posthogServer, type PosthogApi } from "../src/mcp/posthog";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

function authorizedFetch(personalKey: string): PosthogApi["fetch"] {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    headers.set("Authorization", `Bearer ${personalKey}`);
    return fetch(input, { ...init, headers });
  };
}

async function main() {
  const projectId = getPosthogProjectId();
  const personalKey = getPosthogPersonalKey();

  if (!projectId) {
    throw new Error("POSTHOG_PROJECT_ID is required.");
  }

  if (!personalKey) {
    throw new Error("POSTHOG_PERSONAL_KEY is required.");
  }

  const server = posthogServer({
    projectId,
    fetch: authorizedFetch(personalKey),
  });
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
