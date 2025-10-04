import Database from 'better-sqlite3';
import path from 'node:path';
import fs from 'node:fs';

const dataDir = path.join(process.cwd(), 'data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = path.join(dataDir, 'noticeboard.sqlite3');
export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

db.exec('PRAGMA foreign_keys = ON;');

export function withTransaction(callback) {
  const transaction = db.transaction(callback);
  return transaction();
}
