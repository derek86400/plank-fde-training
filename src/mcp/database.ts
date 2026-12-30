import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import * as z from "zod";

export type QueryFn = (
  text: string,
  params?: unknown[],
) => Promise<Record<string, unknown>[]>;

const MAX_QUERY_ROWS = 100;
const SAMPLE_ROW_COUNT = 5;
const TABLE_NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

function textResult(data: unknown) {
  return {
    content: [
      {
        type: "text" as const,
        text: JSON.stringify(data, null, 2),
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

function oneStatement(sql: string): string {
  const statement = sql.trim().replace(/;+\s*$/u, "");

  if (!statement) {
    throw new Error("SQL statement is empty.");
  }

  if (statement.includes(";")) {
    throw new Error("query runs one statement.");
  }

  return statement;
}

function quoteIdent(name: string): string {
  if (!TABLE_NAME.test(name)) {
    throw new Error(`Invalid table name: ${name}`);
  }

  return `"${name}"`;
}

async function listTables(query: QueryFn) {
  return query(
    `select table_name
     from information_schema.tables
     where table_schema = $1 and table_type = $2
     order by table_name`,
    ["public", "BASE TABLE"],
  );
}

async function readSchema(query: QueryFn) {
  const columns = await query(
    `select table_name, column_name, data_type, is_nullable, column_default, ordinal_position
     from information_schema.columns
     where table_schema = $1
     order by table_name, ordinal_position`,
    ["public"],
  );
  const constraints = await query(
    `select c.conname as name,
            c.contype as type,
            t.relname as table_name,
            pg_get_constraintdef(c.oid) as definition
     from pg_constraint c
     join pg_class t on t.oid = c.conrelid
     join pg_namespace n on n.oid = c.connamespace
     where n.nspname = $1
     order by t.relname, c.conname`,
    ["public"],
  );

  return { columns, constraints };
}

export function databaseServer(query: QueryFn): McpServer {
  const server = new McpServer({
    name: "workbot-database",
    version: "1.0.0",
  });

  server.registerTool(
    "query",
    {
      description: "Run one SQL statement and return at most 100 rows.",
      inputSchema: {
        sql: z.string().min(1),
      },
    },
    async ({ sql }) => {
      try {
        const rows = await query(oneStatement(sql));
        return textResult(rows.slice(0, MAX_QUERY_ROWS));
      } catch (error) {
        return errorResult(errorMessage(error));
      }
    },
  );

  server.registerTool(
    "schema",
    {
      description:
        "Return columns from information_schema and constraints from pg_constraint.",
    },
    async () => {
      try {
        return textResult(await readSchema(query));
      } catch (error) {
        return errorResult(errorMessage(error));
      }
    },
  );

  server.registerTool(
    "describe-table",
    {
      description:
        "Return a table's columns, its row count, and 5 sample rows.",
      inputSchema: {
        table: z.string().min(1),
      },
    },
    async ({ table }) => {
      try {
        const ident = quoteIdent(table);
        const tables = await query(
          `select table_name
           from information_schema.tables
           where table_schema = $1 and table_name = $2`,
          ["public", table],
        );

        if (tables.length === 0) {
          return errorResult(`Unknown table: ${table}`);
        }

        const columns = await query(
          `select column_name, data_type, is_nullable, column_default, ordinal_position
           from information_schema.columns
           where table_schema = $1 and table_name = $2
           order by ordinal_position`,
          ["public", table],
        );
        const countRows = await query(
          `select count(*)::int as count from ${ident}`,
        );
        const sample = await query(
          `select * from ${ident} limit ${SAMPLE_ROW_COUNT}`,
        );

        return textResult({
          table,
          columns,
          rowCount: Number(countRows[0]?.count ?? 0),
          sample,
        });
      } catch (error) {
        return errorResult(errorMessage(error));
      }
    },
  );

  server.registerResource(
    "tables",
    "db://tables",
    {
      title: "Tables",
      description: "Tables in the WorkBot database.",
      mimeType: "application/json",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "application/json",
          text: JSON.stringify(await listTables(query), null, 2),
        },
      ],
    }),
  );

  return server;
}
