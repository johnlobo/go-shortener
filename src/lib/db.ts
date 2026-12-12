import { DatabaseSync } from 'node:sqlite';
import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

export type Db = DatabaseSync;

const SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS links (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  url TEXT NOT NULL,
  owner TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  expires_at TEXT,
  clicks INTEGER NOT NULL DEFAULT 0,
  last_clicked_at TEXT
);
CREATE INDEX IF NOT EXISTS links_owner ON links(owner, created_at);
CREATE TABLE IF NOT EXISTS clicks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_id INTEGER NOT NULL REFERENCES links(id) ON DELETE CASCADE,
  at TEXT NOT NULL,
  referrer_host TEXT
);
CREATE INDEX IF NOT EXISTS clicks_link ON clicks(link_id, at);
`;

export function openDb(path: string): Db {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  if (path !== ':memory:') db.exec('PRAGMA journal_mode = WAL;');
  db.exec(SCHEMA);
  return db;
}

let shared: Db | undefined;

export function getDb(): Db {
  if (!shared) shared = openDb(join(process.env.DATA_DIR ?? './data', 'go.db'));
  return shared;
}
