import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

export type DB = Database.Database;

const SCHEMA_PATH = path.join(process.cwd(), "db", "schema.sql");

export const DEFAULT_DB_PATH = path.join(process.cwd(), "data", "app.db");

export function createDatabase(file: string): DB {
  if (file !== ":memory:") {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }
  const db = new Database(file);
  db.pragma("foreign_keys = ON");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf8"));
  return db;
}

const globalForDb = globalThis as unknown as { db?: DB };

export function getDb(): DB {
  if (!globalForDb.db) {
    globalForDb.db = createDatabase(process.env.DATABASE_PATH ?? DEFAULT_DB_PATH);
  }
  return globalForDb.db;
}
