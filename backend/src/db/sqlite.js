/* Purpose: Open the SQLite database and apply feature migrations for registration storage. */
import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';

/**
 * Ensure the target directory exists when a file-backed SQLite database is used.
 * @param {string} databasePath
 */
function ensureDatabaseDirectory(databasePath) {
  if (databasePath === ':memory:') {
    return;
  }

  fs.mkdirSync(path.dirname(databasePath), { recursive: true });
}

/**
 * Run all SQL migrations in lexical order.
 * @param {Database.Database} db
 */
export function runMigrations(db) {
  const migrationsDir = new URL('./migrations/', import.meta.url);
  const migrationFiles = fs
    .readdirSync(migrationsDir)
    .filter((fileName) => fileName.endsWith('.sql'))
    .sort();

  for (const fileName of migrationFiles) {
    const sql = fs.readFileSync(new URL(fileName, migrationsDir), 'utf8');
    const statements = sql
      .split(/;\s*(?:\r?\n|$)/u)
      .map((statement) => statement.trim())
      .filter(Boolean);

    for (const statement of statements) {
      try {
        db.exec(`${statement};`);
      } catch (error) {
        if (
          error instanceof Error &&
          /duplicate column name/iu.test(error.message)
        ) {
          continue;
        }

        throw error;
      }
    }
  }
}

/**
 * Create a configured SQLite connection for the registration feature.
 * @param {{ databasePath: string }} options
 * @returns {Database.Database}
 */
export function createSqliteConnection({ databasePath }) {
  ensureDatabaseDirectory(databasePath);

  const db = new Database(databasePath);
  db.pragma('foreign_keys = ON');

  if (databasePath !== ':memory:') {
    db.pragma('journal_mode = WAL');
  }

  runMigrations(db);
  return db;
}
