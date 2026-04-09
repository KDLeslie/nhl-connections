#!/usr/bin/env node
/* Purpose: Additively merge historical teammate relationships from a SQLite active snapshot into Neo4j without deleting existing data. */

import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';

const requireFromBackend = createRequire(new URL('../backend/package.json', import.meta.url));
const Database = requireFromBackend('better-sqlite3');
const neo4j = requireFromBackend('neo4j-driver');

const DEFAULT_ENV_FILE = 'deploy/production/backend.env';
const DEFAULT_START_YEAR = 1980;
const DEFAULT_END_YEAR = 1999;
const DEFAULT_CHUNK_SIZE = 1000;

function printUsage() {
  console.log([
    'Usage:',
    '  node scripts/append-historic-seasons-to-neo4j.mjs --source-sqlite-path <path> [options]',
    '',
    'Required:',
    '  --source-sqlite-path <path>   SQLite file that contains dataset_refresh_published_versions',
    '',
    'Options:',
    `  --env-file <path>            Env file to preload (default: ${DEFAULT_ENV_FILE})`,
    '  --neo4j-uri <uri>            Neo4j Bolt URI (default: env GRAPH_NEO4J_URI)',
    '  --neo4j-username <user>      Neo4j username (default: env GRAPH_NEO4J_USERNAME)',
    '  --neo4j-password <pass>      Neo4j password (default: env GRAPH_NEO4J_PASSWORD)',
    '  --neo4j-database <name>      Neo4j database (default: env GRAPH_NEO4J_DATABASE or neo4j)',
    `  --start-year <year>          Lower bound season year (default: ${DEFAULT_START_YEAR})`,
    `  --end-year <year>            Upper bound season year (default: ${DEFAULT_END_YEAR})`,
    `  --chunk-size <n>             Rows per write batch (default: ${DEFAULT_CHUNK_SIZE})`,
    '  --apply                       Perform writes (default: dry-run only)',
    '  --help                        Show this help',
    '',
    'Examples:',
    '  node scripts/append-historic-seasons-to-neo4j.mjs --source-sqlite-path /tmp/manual-refresh-rebuild.sqlite',
    '  node scripts/append-historic-seasons-to-neo4j.mjs --source-sqlite-path /tmp/manual-refresh-rebuild.sqlite --apply'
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
    const next = argv[index + 1];
    const hasValue = typeof next === 'string' && !next.startsWith('--');
    options.set(key, hasValue ? next : true);
    if (hasValue) {
      index += 1;
    }
  }
  return options;
}

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseInteger(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) ? parsed : fallback;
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

function normalizeOptionalName(value) {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildSqliteIterator(db, startYear, endYear) {
  const statement = db.prepare(`
    WITH active AS (
      SELECT relationship_snapshot
      FROM dataset_refresh_published_versions
      WHERE is_current = 1
      LIMIT 1
    )
    SELECT
      json_extract(value, '$.relationshipId') AS relationshipId,
      json_extract(value, '$.playerAId') AS playerAId,
      json_extract(value, '$.playerBId') AS playerBId,
      json_extract(value, '$.playerADisplayName') AS playerADisplayName,
      json_extract(value, '$.playerBDisplayName') AS playerBDisplayName,
      json_extract(value, '$.supportingGameId') AS supportingGameId,
      json_extract(value, '$.supportingGameType') AS supportingGameType,
      json_extract(value, '$.supportingSeasonLabel') AS supportingSeasonLabel,
      json_extract(value, '$.supportingTeamId') AS supportingTeamId
    FROM active, json_each(active.relationship_snapshot)
    WHERE CAST(substr(json_extract(value, '$.supportingSeasonLabel'), 1, 4) AS INTEGER)
      BETWEEN ? AND ?
    ORDER BY json_extract(value, '$.relationshipId')
  `);

  return statement.iterate(startYear, endYear);
}

async function getExistingRelationshipCount(session, startYear, endYear) {
  const result = await session.run(
    `MATCH ()-[relationship:TEAMMATE]->()
     WHERE relationship.supportingSeasonLabel =~ '^\\\\d{4}.*'
       AND toInteger(substring(relationship.supportingSeasonLabel, 0, 4)) >= $startYear
       AND toInteger(substring(relationship.supportingSeasonLabel, 0, 4)) <= $endYear
     RETURN count(relationship) AS relationshipCount`,
    {
      endYear: neo4j.int(endYear),
      startYear: neo4j.int(startYear)
    }
  );

  return neo4j.integer.toNumber(result.records[0].get('relationshipCount'));
}

async function writeChunk({ batchId, chunk, occurredAt, session }) {
  const result = await session.run(
    `UNWIND $rows AS row
     MERGE (playerA:CanonicalPlayer {canonicalPlayerId: row.playerAId})
     ON CREATE SET playerA.displayName = coalesce(row.playerADisplayName, row.playerAId),
                   playerA.lastGraphWriteAt = $occurredAt,
                   playerA.lastSourceUpdateAt = $occurredAt,
                   playerA.normalizedName = toLower(coalesce(row.playerADisplayName, row.playerAId)),
                   playerA.sourceAttributesJson = '{}',
                   playerA.status = 'active'
     MERGE (playerB:CanonicalPlayer {canonicalPlayerId: row.playerBId})
     ON CREATE SET playerB.displayName = coalesce(row.playerBDisplayName, row.playerBId),
                   playerB.lastGraphWriteAt = $occurredAt,
                   playerB.lastSourceUpdateAt = $occurredAt,
                   playerB.normalizedName = toLower(coalesce(row.playerBDisplayName, row.playerBId)),
                   playerB.sourceAttributesJson = '{}',
                   playerB.status = 'active'
     MERGE (playerA)-[relationship:TEAMMATE {relationshipId: row.relationshipId}]->(playerB)
     ON CREATE SET relationship.batchId = $batchId,
                   relationship.isInQueryReadySnapshot = true,
                   relationship.lastQueryReadyAt = $occurredAt,
                   relationship.lastValidatedFromSourceAt = $occurredAt,
                   relationship.relationshipStatus = 'active',
                   relationship.sourceSnapshotId = $batchId,
                   relationship.supportingGameId = row.supportingGameId,
                   relationship.supportingGameType = row.supportingGameType,
                   relationship.supportingSeasonLabel = row.supportingSeasonLabel,
                   relationship.supportingTeamId = row.supportingTeamId`,
    {
      batchId,
      occurredAt,
      rows: chunk
    }
  );

  return result.summary.counters.updates();
}

function normalizeRow(row) {
  const relationshipId = String(row.relationshipId ?? '').trim();
  const playerAId = String(row.playerAId ?? '').trim();
  const playerBId = String(row.playerBId ?? '').trim();
  const supportingGameId = String(row.supportingGameId ?? '').trim();
  const supportingGameType = String(row.supportingGameType ?? '').trim();
  const supportingSeasonLabel = String(row.supportingSeasonLabel ?? '').trim();
  const supportingTeamId = String(row.supportingTeamId ?? '').trim();

  if (
    relationshipId.length === 0 ||
    playerAId.length === 0 ||
    playerBId.length === 0 ||
    supportingGameId.length === 0 ||
    supportingGameType.length === 0 ||
    supportingSeasonLabel.length === 0 ||
    supportingTeamId.length === 0
  ) {
    return null;
  }

  return {
    playerADisplayName: normalizeOptionalName(row.playerADisplayName),
    playerAId,
    playerBDisplayName: normalizeOptionalName(row.playerBDisplayName),
    playerBId,
    relationshipId,
    supportingGameId,
    supportingGameType,
    supportingSeasonLabel,
    supportingTeamId
  };
}

async function run() {
  const args = parseCliArgs(process.argv.slice(2));

  if (args.has('help')) {
    printUsage();
    return;
  }

  const sourceSqlitePathRaw = String(args.get('source-sqlite-path') ?? '').trim();
  if (sourceSqlitePathRaw.length === 0) {
    printUsage();
    throw new Error('--source-sqlite-path is required.');
  }

  const sourceSqlitePath = path.resolve(sourceSqlitePathRaw);
  if (!fs.existsSync(sourceSqlitePath)) {
    throw new Error(`Source SQLite file does not exist: ${sourceSqlitePath}`);
  }

  const envFilePath = args.get('env-file')
    ? path.resolve(String(args.get('env-file')))
    : path.resolve(process.cwd(), DEFAULT_ENV_FILE);
  loadEnvFileIntoProcess(envFilePath);

  const startYear = parseInteger(args.get('start-year'), DEFAULT_START_YEAR);
  const endYear = parseInteger(args.get('end-year'), DEFAULT_END_YEAR);
  if (endYear < startYear) {
    throw new Error('--end-year must be greater than or equal to --start-year.');
  }

  const chunkSize = parsePositiveInteger(args.get('chunk-size'), DEFAULT_CHUNK_SIZE);
  const applyWrites = args.has('apply');

  const neo4jUri = String(args.get('neo4j-uri') ?? process.env.GRAPH_NEO4J_URI ?? '').trim();
  const neo4jUsername = String(
    args.get('neo4j-username') ?? process.env.GRAPH_NEO4J_USERNAME ?? 'neo4j'
  ).trim();
  const neo4jPassword = String(
    args.get('neo4j-password') ?? process.env.GRAPH_NEO4J_PASSWORD ?? ''
  ).trim();
  const neo4jDatabase = String(
    args.get('neo4j-database') ?? process.env.GRAPH_NEO4J_DATABASE ?? 'neo4j'
  ).trim();

  if (neo4jUri.length === 0) {
    throw new Error('Neo4j URI is required. Provide --neo4j-uri or GRAPH_NEO4J_URI.');
  }

  if (applyWrites && neo4jPassword.length === 0) {
    throw new Error('Neo4j password is required when --apply is used.');
  }

  console.log(`Source SQLite: ${sourceSqlitePath}`);
  console.log(`Season window: ${startYear}..${endYear}`);
  console.log(`Neo4j: ${neo4jUri} (database=${neo4jDatabase})`);
  console.log(`Mode: ${applyWrites ? 'apply' : 'dry-run'}`);

  const db = new Database(sourceSqlitePath, {
    fileMustExist: true,
    readonly: true
  });

  const iterator = buildSqliteIterator(db, startYear, endYear);
  let rowsScanned = 0;
  let rowsEligible = 0;
  let rowsSkipped = 0;

  const driver = applyWrites
    ? neo4j.driver(neo4jUri, neo4j.auth.basic(neo4jUsername, neo4jPassword))
    : null;
  const session = applyWrites
    ? driver.session({
      database: neo4jDatabase,
      defaultAccessMode: neo4j.session.WRITE
    })
    : null;

  let beforeCount = null;
  let afterCount = null;
  let nodesCreated = 0;
  let relationshipsCreated = 0;
  const occurredAt = new Date().toISOString();
  const batchId = `manual-append-${startYear}-${endYear}-${occurredAt}`;

  try {
    if (session) {
      beforeCount = await getExistingRelationshipCount(session, startYear, endYear);
      console.log(`Existing TEAMMATE relationships in window before import: ${beforeCount}`);
    }

    let chunk = [];
    for (const rawRow of iterator) {
      rowsScanned += 1;
      const normalized = normalizeRow(rawRow);
      if (!normalized) {
        rowsSkipped += 1;
        continue;
      }

      rowsEligible += 1;
      chunk.push(normalized);

      if (chunk.length >= chunkSize) {
        if (session) {
          const counters = await writeChunk({
            batchId,
            chunk,
            occurredAt,
            session
          });
          nodesCreated += counters.nodesCreated ?? 0;
          relationshipsCreated += counters.relationshipsCreated ?? 0;
        }

        if (rowsEligible % 10000 === 0) {
          console.log(`Processed ${rowsEligible} eligible rows...`);
        }
        chunk = [];
      }
    }

    if (chunk.length > 0 && session) {
      const counters = await writeChunk({
        batchId,
        chunk,
        occurredAt,
        session
      });
      nodesCreated += counters.nodesCreated ?? 0;
      relationshipsCreated += counters.relationshipsCreated ?? 0;
    }

    if (session) {
      afterCount = await getExistingRelationshipCount(session, startYear, endYear);
    }
  } finally {
    db.close();
    if (session) {
      await session.close();
    }
    if (driver) {
      await driver.close();
    }
  }

  console.log('Summary:');
  console.log(`  Scanned rows: ${rowsScanned}`);
  console.log(`  Eligible rows: ${rowsEligible}`);
  console.log(`  Skipped malformed rows: ${rowsSkipped}`);

  if (applyWrites) {
    console.log(`  Neo4j nodes created: ${nodesCreated}`);
    console.log(`  Neo4j relationships created: ${relationshipsCreated}`);
    console.log(`  Neo4j window count before: ${beforeCount}`);
    console.log(`  Neo4j window count after: ${afterCount}`);
    console.log('Completed additive merge without deleting existing relationships.');
  } else {
    console.log('Dry-run complete. Re-run with --apply to write to Neo4j.');
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
