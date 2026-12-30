import { expect, test } from "vitest";

import { query } from "@/lib/db";
import { saveNote } from "@/lib/notes";

test("saveNote stores the note through the query helper", async () => {
  const note = await saveNote("Remember the lobby printer.");

  const rows = await query<{ id: string; text: string; created_at: string }>(
    "select id, text, created_at from notes where id = $1",
    [note.id],
  );

  expect(rows).toEqual([
    { id: note.id, text: note.text, created_at: note.createdAt },
  ]);
});
