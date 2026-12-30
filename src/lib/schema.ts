export const schema = [
  `CREATE TABLE IF NOT EXISTS requests (
    id text PRIMARY KEY,
    title text NOT NULL,
    details text NOT NULL,
    team text NOT NULL,
    priority text NOT NULL,
    status text NOT NULL,
    created_at text NOT NULL
  )`,
  `ALTER TABLE requests ADD COLUMN IF NOT EXISTS created_seq bigserial`,
  `CREATE TABLE IF NOT EXISTS notes (
    id text PRIMARY KEY,
    text text NOT NULL,
    created_at text NOT NULL
  )`,
];
