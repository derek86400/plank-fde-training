import { mkdir } from "node:fs/promises";

import { PGlite } from "@electric-sql/pglite";
import postgres from "postgres";

import { getDatabaseUrl } from "@/lib/config";
import { schema } from "@/lib/schema";

type Row = Record<string, unknown>;

type QueryClient = {
  run: (text: string, params: unknown[]) => Promise<Row[]>;
};

const DB_KEY = "workbotDb";

type DbGlobal = typeof globalThis & {
  [DB_KEY]?: Promise<QueryClient>;
};

function isPostgresUrl(url: string): boolean {
  return url.startsWith("postgres://") || url.startsWith("postgresql://");
}

async function openClient(): Promise<QueryClient> {
  const url = getDatabaseUrl();

  if (url && isPostgresUrl(url)) {
    const sql = postgres(url);
    return {
      async run(text, params) {
        const rows = await sql.unsafe(text, params as never[]);
        return [...rows] as Row[];
      },
    };
  }

  if (url && url !== "memory://") {
    throw new Error(`Unsupported DATABASE_URL: ${url}`);
  }

  const dataDir = url === "memory://" ? "memory://" : ".data/pg";
  if (dataDir !== "memory://") {
    await mkdir(dataDir, { recursive: true });
  }

  const db = new PGlite(dataDir);
  await db.waitReady;

  return {
    async run(text, params) {
      const result = await db.query<Row>(text, params);
      return result.rows;
    },
  };
}

async function start(): Promise<QueryClient> {
  const client = await openClient();

  for (const statement of schema) {
    await client.run(statement, []);
  }

  return client;
}

function getClient(): Promise<QueryClient> {
  const globalStore = globalThis as DbGlobal;
  globalStore[DB_KEY] ??= start();
  return globalStore[DB_KEY];
}

export async function query<T extends Row = Row>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const client = await getClient();
  return (await client.run(text, params)) as T[];
}
