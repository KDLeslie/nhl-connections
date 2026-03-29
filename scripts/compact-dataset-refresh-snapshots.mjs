#!/usr/bin/env node
/* Purpose: Remove stored UC-38 relationship snapshots from SQLite and VACUUM the file to reclaim space. */

import fs from 'node:fs';
import path from 'node:path';
import { createSqliteConnection } from '../backend/src/db/sqlite.js';

function printUsage() {
  console.log([
    'Usage:',
    '  node scripts/compact-dataset-refresh-snapshots.mjs [options]',
    '',
    'Options:',
    '  --env-file <path>   Env file to load first (default: deploy/production/backend.env)',
    '  --sqlite-path <p>   Override SQLite database path used by this host-run script',
    '  --skip-vacuum       Clear snapshot payloads without running VACUUM',
    '  --help              Show help'
  ].join('\n'));
}

function parseCliArgs(argv) {
  const options = new Map();
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith('--')) {
      continue;
    }

    const key = token.slice(2);
    const nextToken = argv[index + 1];
    const hasValue = typeof nextToken === 'string' && !nextToken.startsWith('--');
    options.set(key, hasValue ? nextToken : true);
    if (hasValue) {
      index += 1;
    }
  }
  return options;
}

function parseEnvFile(filePath) {
  if (!filePath || !fs.existsSync(filePath)) {
    return {};
  }

  const parsed = {};
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/u);
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (trimmed.length === 0 || trimmed.startsWith('#')) {
      return;
    }

    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex < 0) {
      return;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    parsed[key] = value;
  });
  return parsed;
}

function loadEnvFileIntoProcess(filePath) {
  const parsed = parseEnvFile(filePath);
  Object.entries(parsed).forEach(([key, value]) => {
    if (typeof process.env[key] === 'undefined') {
      process.env[key] = value;
    }
  });
}

function resolveHostSqlitePath(sqlitePath) {
  if (typeof sqlitePath !== 'string' || sqlitePath.trim().length === 0) {
    return path.resolve(process.cwd(), 'ops-data/sqlite/registration.sqlite');
  }

  const trimmed = sqlitePath.trim();
  const isContainerPath = trimmed === '/data/sqlite' || trimmed.startsWith('/data/sqlite/');
  if (!isContainerPath) {
    return trimmed;
  }

  const basename = path.basename(trimmed);
  const fileName = basename.includes('.') ? basename : 'registration.sqlite';
  return path.resolve(process.cwd(), `ops-data/sqlite/${fileName}`);
}

function readDatabaseStats(db) {
  const { page_count: pageCount } = db.prepare('PRAGMA page_count').get();
  const { page_size: pageSize } = db.prepare('PRAGMA page_size').get();
  const { freelist_count: freelistCount } = db.prepare('PRAGMA freelist_count').get();
  const usedBytes = pageSize * (pageCount - freelistCount);
  return {
    freelistCount,
    pageCount,
    pageSize,
    usedBytes
  };
}

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 B';
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(unitIndex === 0 ? 0 : 2)} ${units[unitIndex]}`;
}

function readSnapshotPayloadStats(db) {
  const candidate = db.prepare(`
    SELECT COUNT(*) AS row_count, COALESCE(SUM(LENGTH(relationship_snapshot)), 0) AS total_bytes
    FROM dataset_refresh_candidate_versions
    WHERE relationship_snapshot IS NOT NULL
      AND relationship_snapshot != '[]'
  `).get();
  const published = db.prepare(`
    SELECT COUNT(*) AS row_count, COALESCE(SUM(LENGTH(relationship_snapshot)), 0) AS total_bytes
    FROM dataset_refresh_published_versions
    WHERE relationship_snapshot IS NOT NULL
      AND relationship_snapshot != '[]'
  `).get();

  return {
    candidateRows: candidate.row_count ?? 0,
    candidateBytes: candidate.total_bytes ?? 0,
    publishedRows: published.row_count ?? 0,
    publishedBytes: published.total_bytes ?? 0
  };
}

function run() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.has('help')) {
    printUsage();
    return;
  }

  const envFilePath = args.get('env-file')
    ? path.resolve(String(args.get('env-file')))
    : path.resolve(process.cwd(), 'deploy/production/backend.env');
  loadEnvFileIntoProcess(envFilePath);

  const sqlitePathFromArgs = args.get('sqlite-path')
    ? path.resolve(String(args.get('sqlite-path')))
    : null;
  const sqlitePath = resolveHostSqlitePath(sqlitePathFromArgs ?? process.env.SQLITE_DB_PATH);
  const shouldVacuum = !args.has('skip-vacuum');

  console.log(`SQLite path: ${sqlitePath}`);
  console.log(`VACUUM after cleanup: ${shouldVacuum ? 'enabled' : 'disabled'}`);

  const db = createSqliteConnection({
    databasePath: sqlitePath
  });

  try {
    const beforeStats = readDatabaseStats(db);
    const beforePayloadStats = readSnapshotPayloadStats(db);

    console.log(
      `Stored snapshot payloads before cleanup: ` +
      `candidate=${beforePayloadStats.candidateRows} (${formatBytes(beforePayloadStats.candidateBytes)}), ` +
      `published=${beforePayloadStats.publishedRows} (${formatBytes(beforePayloadStats.publishedBytes)})`
    );
    console.log(`SQLite used size before cleanup: ${formatBytes(beforeStats.usedBytes)}`);

    const candidateResult = db.prepare(`
      UPDATE dataset_refresh_candidate_versions
      SET relationship_snapshot = '[]'
      WHERE relationship_snapshot IS NOT NULL
        AND relationship_snapshot != '[]'
    `).run();
    const publishedResult = db.prepare(`
      UPDATE dataset_refresh_published_versions
      SET relationship_snapshot = '[]'
      WHERE relationship_snapshot IS NOT NULL
        AND relationship_snapshot != '[]'
    `).run();

    console.log(
      `Cleared snapshot payloads: candidate=${candidateResult.changes}, published=${publishedResult.changes}`
    );

    if (shouldVacuum) {
      console.log('Running VACUUM to reclaim disk space...');
      db.exec('VACUUM;');
    }

    const afterStats = readDatabaseStats(db);
    const afterPayloadStats = readSnapshotPayloadStats(db);

    console.log(
      `Stored snapshot payloads after cleanup: ` +
      `candidate=${afterPayloadStats.candidateRows} (${formatBytes(afterPayloadStats.candidateBytes)}), ` +
      `published=${afterPayloadStats.publishedRows} (${formatBytes(afterPayloadStats.publishedBytes)})`
    );
    console.log(`SQLite used size after cleanup: ${formatBytes(afterStats.usedBytes)}`);
    console.log(
      `Approximate reclaimed space: ${formatBytes(Math.max(0, beforeStats.usedBytes - afterStats.usedBytes))}`
    );
  } finally {
    db.close();
  }
}

run();
