import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = process.env.DATA_DIR ?? "users"; // production: /data/users
const EVAL_DB_PATH = process.env.EVAL_DB_PATH;    // evals only: one fixed file for every user

const PROFILE_SCHEMA = `
  CREATE TABLE IF NOT EXISTS profile (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    bot_name TEXT
  );
`;

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS receipts (
    id INTEGER PRIMARY KEY,
    store TEXT NOT NULL,
    date TEXT,
    subtotal_cents INTEGER,
    tax_cents INTEGER,
    total_cents INTEGER NOT NULL,
    points_program TEXT,
    points_earned REAL,
    points_balance REAL,
    points_expiry TEXT,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS items (
    id INTEGER PRIMARY KEY,
    receipt_id INTEGER NOT NULL REFERENCES receipts(id) ON DELETE CASCADE,
    raw_text TEXT NOT NULL,
    name TEXT NOT NULL,
    quantity REAL NOT NULL,
    line_total_cents INTEGER NOT NULL,
    category TEXT NOT NULL,
    uncertain INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_items_receipt ON items(receipt_id);
`;

const writeConns = new Map<number, Database.Database>();
const readConns = new Map<number, Database.Database>();

function assertChatId(chatId: number): void {
  if (!Number.isSafeInteger(chatId)) throw new Error("Invalid chat id");
}

function dbPath(chatId: number): string {
  assertChatId(chatId);
  return EVAL_DB_PATH ?? path.join(DATA_DIR, `${chatId}.db`);
}

function migrate(db: Database.Database): void {
  const version = db.pragma("user_version", { simple: true }) as number;
  if (version < 1) {
    db.exec(SCHEMA);
    db.pragma("user_version = 1");
  }
  if (version < 2) {
    db.exec(PROFILE_SCHEMA);
    db.pragma("user_version = 2");
  }
}

export function getDb(chatId: number): Database.Database {
  const cached = writeConns.get(chatId);
  if (cached) return cached;

  const file = dbPath(chatId);
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const db = new Database(file);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  migrate(db);

  writeConns.set(chatId, db);
  return db;
}

export function getReadDb(chatId: number): Database.Database {
  const cached = readConns.get(chatId);
  if (cached) return cached;

  getDb(chatId); // make sure the file exists and is up to date first
  const db = new Database(dbPath(chatId), { readonly: true, fileMustExist: true });

  readConns.set(chatId, db);
  return db;
}

export function userExists(chatId: number): boolean {
  return fs.existsSync(dbPath(chatId));
}