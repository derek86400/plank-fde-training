// Notes WorkBot keeps for later, stored through the Day 5 query helper.

import { randomUUID } from "node:crypto";

import { query } from "@/lib/db";

export type Note = {
  id: string;
  text: string;
  createdAt: string;
};

export async function saveNote(text: string): Promise<Note> {
  const note: Note = {
    id: randomUUID(),
    text,
    createdAt: new Date().toISOString(),
  };

  await query("insert into notes (id, text, created_at) values ($1, $2, $3)", [
    note.id,
    note.text,
    note.createdAt,
  ]);

  return note;
}
