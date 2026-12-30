import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, expect, test } from "vitest";

import { query } from "@/lib/db";
import { createRequest, resetRequests } from "@/lib/requests";

import { databaseServer } from "./database";

let client: Client;

beforeEach(async () => {
  await resetRequests();
  const server = databaseServer(query);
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
});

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

test("database MCP tools and the tables resource read the requests table", async () => {
  const created = await createRequest({
    title: "Replace the lobby printer",
    details: "The tray jams.",
    team: "operations",
    priority: "high",
  });

  const tools = await client.listTools();
  expect(tools.tools.map((tool) => tool.name).sort()).toEqual([
    "describe-table",
    "query",
    "schema",
  ]);

  const queryResult = await client.callTool({
    name: "query",
    arguments: {
      sql: "select id, title from requests order by created_seq desc",
    },
  });
  expect(JSON.parse(toolText(queryResult))).toEqual([
    { id: created.id, title: created.title },
  ]);

  const schemaResult = await client.callTool({ name: "schema", arguments: {} });
  const schema = JSON.parse(toolText(schemaResult)) as {
    columns: Array<{ table_name: string; column_name: string }>;
    constraints: Array<{ table_name: string; name: string }>;
  };
  expect(
    schema.columns.some(
      (column) =>
        column.table_name === "requests" && column.column_name === "id",
    ),
  ).toBe(true);
  expect(
    schema.constraints.some(
      (constraint) =>
        constraint.table_name === "requests" &&
        constraint.name === "requests_pkey",
    ),
  ).toBe(true);

  const describeResult = await client.callTool({
    name: "describe-table",
    arguments: { table: "requests" },
  });
  const described = JSON.parse(toolText(describeResult)) as {
    table: string;
    columns: Array<{ column_name: string }>;
    rowCount: number;
    sample: Array<{ id: string }>;
  };
  expect(described.table).toBe("requests");
  expect(described.rowCount).toBe(1);
  expect(described.columns.map((column) => column.column_name)).toContain("id");
  expect(described.sample).toEqual([
    expect.objectContaining({ id: created.id }),
  ]);

  const resources = await client.listResources();
  expect(resources.resources.map((resource) => resource.uri)).toContain(
    "db://tables",
  );

  const tables = await client.readResource({ uri: "db://tables" });
  const first = tables.contents[0];
  const text = first && "text" in first ? first.text : "";
  expect(JSON.parse(text)).toEqual([
    { table_name: "notes" },
    { table_name: "requests" },
  ]);
});
