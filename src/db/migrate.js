import { db } from './index.js';

// idempotent migrations using a simple key-value table
function ensureMigrationsTable() {
  db.exec(`CREATE TABLE IF NOT EXISTS _migrations (
    id TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  )`);
}

function hasMigration(id) {
  const row = db.prepare('SELECT 1 FROM _migrations WHERE id = ?').get(id);
  return !!row;
}

function applyMigration(id, sql) {
  if (hasMigration(id)) return;
  const run = db.transaction(() => {
    db.exec(sql);
    db.prepare('INSERT INTO _migrations (id) VALUES (?)').run(id);
  });
  run();
}

export function migrate() {
  ensureMigrationsTable();

  // users table with roles: admin, staff, student
  applyMigration('001_create_users', `
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK (role IN ('admin','staff','student')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
    CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
  `);

  // notices table
  applyMigration('002_create_notices', `
    CREATE TABLE IF NOT EXISTS notices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      content TEXT NOT NULL,
      audience TEXT NOT NULL CHECK (audience IN ('all','staff','students')) DEFAULT 'all',
      author_id INTEGER,
      published_at TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY(author_id) REFERENCES users(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_notices_audience ON notices(audience);
    CREATE INDEX IF NOT EXISTS idx_notices_published ON notices(published_at);
  `);

  // updated_at will be maintained in application code
}

if (process.env.CLI_MIGRATE === '1') {
  migrate();
}
