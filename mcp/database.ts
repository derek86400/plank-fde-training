import { existsSync } from "node:fs";

import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import postgres from "postgres";

import { getDatabaseUrl } from "../src/lib/config";
import { databaseServer, type QueryFn } from "../src/mcp/database";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

function isPostgresUrl(url: string): boolean {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

function openReadOnlyQuery(url: string): QueryFn {
  const sql = postgres(url, {
    max: 1,
    connection: {
      default_transaction_read_only: true,
    },
  });

  return async (text, params = []) => {
    const rows = await sql.unsafe(text, params as never[]);
    return [...rows] as Record<string, unknown>[];
  };
}

async function main() {
  const url = getDatabaseUrl();

  if (!url || !isPostgresUrl(url)) {
    throw new Error("DATABASE_URL must be a postgres:// URL.");
  }

  const server = databaseServer(openReadOnlyQuery(url));
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(message);
  process.exit(1);
});
