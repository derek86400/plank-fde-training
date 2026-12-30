import { expect, test } from "vitest";

import { query } from "@/lib/db";
import { schema } from "@/lib/schema";

test("query returns rows as objects and binds $1 parameters", async () => {
  const rows = await query<{ value: string; n: number }>(
    "select $1::text as value, $2::int as n",
    ["lobby printer", 2],
  );

  expect(rows).toEqual([{ value: "lobby printer", n: 2 }]);
});

test("startup runs the schema and the statements are safe to run again", async () => {
  const tables = await query<{ table_name: string }>(
    `select table_name
     from information_schema.tables
     where table_schema = 'public' and table_name = $1`,
    ["requests"],
  );

  expect(tables).toEqual([{ table_name: "requests" }]);

  for (const statement of schema) {
    await query(statement);
  }

  await query(
    `insert into requests (id, title, details, team, priority, status, created_at)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      "req-1",
      "Replace the lobby printer",
      "The tray jams.",
      "operations",
      "high",
      "open",
      "2026-12-29T00:00:00.000Z",
    ],
  );

  const stored = await query<{ id: string; title: string }>(
    "select id, title from requests where id = $1",
    ["req-1"],
  );

  expect(stored).toEqual([{ id: "req-1", title: "Replace the lobby printer" }]);

  await query("DELETE FROM requests WHERE id = $1", ["req-1"]);
});
