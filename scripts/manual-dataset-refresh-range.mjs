#!/usr/bin/env node
/* Purpose: Backfill UC-38 dataset refresh data for any inclusive UTC date range without waiting for scheduler ticks. */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createApp } from '../backend/src/api/server.js';

const TERMINAL_FAILURE_STATUSES = new Set(['failed_fetch', 'failed_integrity']);
const DEFAULT_BACKEND_SERVICE_NAME = 'backend';
const DEFAULT_COMPOSE_FILE_NAME = 'docker-compose.production.yml';

function printUsage() {
  console.log([
    'Usage:',
    '  node scripts/manual-dataset-refresh-range.mjs --start YYYY-MM-DD --end YYYY-MM-DD [options]',
    '',
    'Required:',
    '  --start <date>      Inclusive UTC start date (YYYY-MM-DD)',
    '  --end <date>        Inclusive UTC end date (YYYY-MM-DD)',
    '',
    'Optional:',
    '  --env-file <path>   Env file to load first (default: deploy/production/backend.env)',
    '  --sqlite-path <p>   Override SQLite database path used by this host-run script',
    '  --neo4j-uri <uri>   Override Neo4j URI used by this host-run script',
    '  --wait-ms <ms>      Wait time when another refresh is in progress (default: 1000)',
    '  --max-wait <count>  Max retries while waiting for active refresh to finish (default: 60)',
    `  --compose-file <p>  Docker compose file path (default: ${DEFAULT_COMPOSE_FILE_NAME})`,
    `  --backend-service <name> Docker compose backend service name (default: ${DEFAULT_BACKEND_SERVICE_NAME})`,
    '  --restart-backend <true|false> Restart backend after published changes (default: true)',
    '  --no-backend-restart Disable backend restart even if publications occurred',
    '  --help              Show help'
  ].join('\n'));
}

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseBooleanOption(value, fallback) {
  if (typeof value === 'boolean') {
    return value;
  }

  const normalized = String(value ?? '').trim().toLowerCase();
  if (normalized.length === 0) {
    return fallback;
  }
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }
  return fallback;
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

function parseUtcDate(dateString, fieldName) {
  if (!/^\d{4}-\d{2}-\d{2}$/u.test(dateString)) {
    throw new Error(`${fieldName} must use YYYY-MM-DD format.`);
  }
  const parsed = new Date(`${dateString}T00:00:00.000Z`);
  if (Number.isNaN(parsed.getTime())) {
    throw new Error(`${fieldName} must be a valid calendar date.`);
  }
  return parsed;
}

function formatStartOfDayIso(datePart) {
  return `${datePart}T00:00:00.000Z`;
}

function formatEndOfDayIso(datePart) {
  return `${datePart}T23:59:59.999Z`;
}

function toIsoOneMillisecondBefore(isoTimestamp) {
  return new Date(Date.parse(isoTimestamp) - 1).toISOString();
}

function* iterateUtcDatePartsInclusive(startDate, endDate) {
  const cursor = new Date(startDate);
  const finish = endDate.getTime();
  while (cursor.getTime() <= finish) {
    yield cursor.toISOString().slice(0, 10);
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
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

function resolveNeo4jContainerIp(composeFilePath) {
  try {
    const containerId = execFileSync(
      'docker',
      ['compose', '-f', composeFilePath, 'ps', '-q', 'neo4j'],
      {
        cwd: process.cwd(),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore']
      }
    ).trim();
    if (containerId.length === 0) {
      return null;
    }

    const ipAddress = execFileSync(
      'docker',
      ['inspect', '-f', '{{range.NetworkSettings.Networks}}{{.IPAddress}}{{end}}', containerId],
      {
        cwd: process.cwd(),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore']
      }
    ).trim();
    if (!/^\d{1,3}(\.\d{1,3}){3}$/u.test(ipAddress)) {
      return null;
    }
    return ipAddress;
  } catch {
    return null;
  }
}

function resolveHostNeo4jUri(neo4jUri, composeFilePath) {
  const fallback = 'bolt://127.0.0.1:7687';
  if (typeof neo4jUri !== 'string' || neo4jUri.trim().length === 0) {
    return fallback;
  }

  try {
    const parsed = new URL(neo4jUri.trim());
    const protocol = parsed.protocol.toLowerCase();
    if (protocol === 'neo4j:') {
      parsed.protocol = 'bolt:';
    }
    if (parsed.hostname === 'neo4j') {
      parsed.hostname = resolveNeo4jContainerIp(composeFilePath) ?? '127.0.0.1';
    }
    const port = parsed.port.length > 0 ? parsed.port : '7687';
    return `${parsed.protocol}//${parsed.hostname}:${port}`;
  } catch {
    return neo4jUri.trim();
  }
}

function restartBackendRuntime({ backendServiceName, composeFilePath }) {
  try {
    execFileSync(
      'docker',
      ['compose', '-f', composeFilePath, 'restart', backendServiceName],
      {
        cwd: process.cwd(),
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe']
      }
    );
    return {
      restarted: true
    };
  } catch (error) {
    const stderrText =
      typeof error?.stderr === 'string'
        ? error.stderr.trim()
        : Buffer.isBuffer(error?.stderr)
          ? String(error.stderr).trim()
          : '';
    const message = stderrText.length > 0
      ? stderrText
      : error instanceof Error
        ? error.message
        : String(error);
    return {
      message,
      restarted: false
    };
  }
}

function sleep(milliseconds) {
  return new Promise((resolve) => {
    setTimeout(resolve, milliseconds);
  });
}

async function createRunWithRetry({
  refreshRunAuditService,
  scheduledStartAt,
  sourceCutoffAt,
  maxWaitAttempts,
  waitMs
}) {
  for (let attempt = 1; attempt <= maxWaitAttempts; attempt += 1) {
    try {
      return refreshRunAuditService.createRun({
        scheduledStartAt,
        sourceCutoffAt,
        triggerType: 'manual_recovery'
      });
    } catch (error) {
      const isInProgress = error?.errorCode === 'dataset_refresh_run_in_progress';
      if (!isInProgress || attempt >= maxWaitAttempts) {
        throw error;
      }
      await sleep(waitMs);
    }
  }

  throw new Error('Unable to create a refresh run.');
}

async function runOneDate({
  datePart,
  services,
  refreshRunAuditService,
  maxWaitAttempts,
  waitMs
}) {
  const sourceWindowStartAt = formatStartOfDayIso(datePart);
  const sourceCutoffAt = formatEndOfDayIso(datePart);
  const sinceCutoffAt = toIsoOneMillisecondBefore(sourceWindowStartAt);
  const scheduledStartAt = new Date().toISOString();

  const refreshRun = await createRunWithRetry({
    maxWaitAttempts,
    refreshRunAuditService,
    scheduledStartAt,
    sourceCutoffAt,
    waitMs
  });

  const refreshRunId = refreshRun.refreshRunId;

  try {
    refreshRunAuditService.markRunStatus(refreshRunId, 'fetching');
    const sourceChanges = await services.refreshRetryPolicy.run(() =>
      services.sourceIngestionClient.fetchEligibleChanges({
        sinceCutoffAt,
        sourceCutoffAt
      })
    );

    if (sourceChanges.length === 0) {
      const completed = refreshRunAuditService.completeNoChangeRun(refreshRunId);
      return {
        publicationOutcomeReason: completed.publicationOutcomeReason,
        refreshRunId,
        runStatus: completed.runStatus,
        sourceChangeCount: 0
      };
    }

    refreshRunAuditService.markRunStatus(refreshRunId, 'validating');
    const normalizedRecords = services.sourceNormalizationService.normalizeRecords(sourceChanges);

    refreshRunAuditService.markRunStatus(refreshRunId, 'applying_updates');
    const candidateDataset = services.candidateDatasetService.createCandidateDataset({
      normalizedRecords,
      refreshRunId,
      sourceWindowEndAt: sourceCutoffAt,
      sourceWindowStartAt
    });

    refreshRunAuditService.markRunStatus(refreshRunId, 'quality_checking');
    const publishedDataset = await services.datasetPublicationService.publishCandidate({
      candidateVersion: candidateDataset,
      refreshRunId,
      sourceCutoffAt
    });

    const completed = refreshRunAuditService.completePublishedRun({
      publishedDataset,
      refreshRunId
    });

    return {
      activeDatasetVersionAfterRun: completed.activeDatasetVersionAfterRun,
      publicationOutcomeReason: completed.publicationOutcomeReason,
      refreshRunId,
      runStatus: completed.runStatus,
      sourceChangeCount: sourceChanges.length
    };
  } catch (error) {
    const classification = services.sourceFailureClassifier.classify(error);
    const fallbackDataset = services.datasetPublicationService.markFallbackDatasetActive();

    services.refreshFailureAlertService.raiseAlert({
      activeDatasetVersionAtAlert: fallbackDataset.datasetVersionId,
      alertType: classification.alertType,
      refreshRunId,
      summary: classification.summary
    });

    const failedRun = refreshRunAuditService.completeFailedRun({
      classification,
      refreshRunId
    });

    return {
      errorMessage: error instanceof Error ? error.message : String(error),
      publicationOutcomeReason: failedRun.publicationOutcomeReason,
      refreshRunId,
      runStatus: failedRun.runStatus,
      sourceChangeCount: null
    };
  }
}

async function closeAppResources(app) {
  try {
    await app.locals.graphContext.repository.close();
  } catch {
    // Ignore close errors so script shutdown remains graceful.
  }

  try {
    app.locals.registrationContext.db.close();
  } catch {
    // Ignore close errors so script shutdown remains graceful.
  }
}

async function run() {
  const args = parseCliArgs(process.argv.slice(2));
  if (args.has('help')) {
    printUsage();
    return;
  }

  const startRaw = String(args.get('start') ?? '').trim();
  const endRaw = String(args.get('end') ?? '').trim();
  if (startRaw.length === 0 || endRaw.length === 0) {
    printUsage();
    throw new Error('--start and --end are required.');
  }

  const startDate = parseUtcDate(startRaw, '--start');
  const endDate = parseUtcDate(endRaw, '--end');
  if (endDate.getTime() < startDate.getTime()) {
    throw new Error('--end must be on or after --start.');
  }

  const envFilePath = args.get('env-file')
    ? path.resolve(String(args.get('env-file')))
    : path.resolve(process.cwd(), 'deploy/production/backend.env');
  const composeFilePath = args.get('compose-file')
    ? path.resolve(String(args.get('compose-file')))
    : path.resolve(process.cwd(), DEFAULT_COMPOSE_FILE_NAME);
  const backendServiceName = String(
    args.get('backend-service') ?? DEFAULT_BACKEND_SERVICE_NAME
  ).trim() || DEFAULT_BACKEND_SERVICE_NAME;
  const restartBackendEnabled = args.has('no-backend-restart')
    ? false
    : parseBooleanOption(args.get('restart-backend'), true);
  loadEnvFileIntoProcess(envFilePath);
  const sqlitePathFromArgs = args.get('sqlite-path')
    ? path.resolve(String(args.get('sqlite-path')))
    : null;
  const resolvedSqlitePath = resolveHostSqlitePath(
    sqlitePathFromArgs ?? process.env.SQLITE_DB_PATH
  );
  const neo4jUriFromArgs = args.get('neo4j-uri')
    ? String(args.get('neo4j-uri')).trim()
    : null;
  const resolvedNeo4jUri = resolveHostNeo4jUri(
    neo4jUriFromArgs ?? process.env.GRAPH_NEO4J_URI,
    composeFilePath
  );
  process.env.SQLITE_DB_PATH = resolvedSqlitePath;
  process.env.GRAPH_NEO4J_URI = resolvedNeo4jUri;

  const waitMs = parsePositiveInteger(args.get('wait-ms'), 1000);
  const maxWaitAttempts = parsePositiveInteger(args.get('max-wait'), 60);
  const allDays = [...iterateUtcDatePartsInclusive(startDate, endDate)];

  console.log(`Starting manual ingestion for ${allDays.length} day(s): ${startRaw} -> ${endRaw}`);
  console.log(`Env file: ${envFilePath}`);
  console.log(`SQLite path: ${resolvedSqlitePath}`);
  console.log(`Neo4j URI: ${resolvedNeo4jUri}`);
  console.log(
    `Backend refresh after publish: ${restartBackendEnabled ? `enabled (${backendServiceName})` : 'disabled'}`
  );
  console.log('Mode: historical backfill (date-window ingestion independent of active cutoff)');

  const app = createApp();
  const services = app.locals.datasetRefreshContext.services;
  const refreshRunAuditService = services.refreshRunAuditService;

  let publishedCount = 0;
  let noChangeCount = 0;
  const failed = [];

  try {
    for (const datePart of allDays) {
      process.stdout.write(`\n[${datePart}] processing ... `);
      const result = await runOneDate({
        datePart,
        maxWaitAttempts,
        refreshRunAuditService,
        services,
        waitMs
      });

      if (TERMINAL_FAILURE_STATUSES.has(result.runStatus)) {
        failed.push(result);
        console.log(`${result.runStatus} (${result.publicationOutcomeReason})`);
        if (result.errorMessage) {
          console.log(`  detail: ${result.errorMessage}`);
        }
        continue;
      }

      if (result.runStatus === 'completed_no_change') {
        noChangeCount += 1;
      }
      if (result.runStatus === 'published') {
        publishedCount += 1;
      }

      console.log(`${result.runStatus}, outcome=${result.publicationOutcomeReason}, sourceChanges=${result.sourceChangeCount}`);
    }
  } finally {
    await closeAppResources(app);
  }

  console.log('\nSummary:');
  console.log(`  Published days: ${publishedCount}`);
  console.log(`  No-change days: ${noChangeCount}`);
  console.log(`  Failed days: ${failed.length}`);

  if (restartBackendEnabled && publishedCount > 0) {
    console.log('\nRefreshing backend runtime graph cache...');
    const restartResult = restartBackendRuntime({
      backendServiceName,
      composeFilePath
    });
    if (restartResult.restarted) {
      console.log(
        `  Backend service '${backendServiceName}' restarted via ${composeFilePath}.`
      );
    } else {
      console.log('  Warning: backend auto-restart failed.');
      console.log(`  Detail: ${restartResult.message}`);
      console.log(
        `  Run manually: docker compose -f ${composeFilePath} restart ${backendServiceName}`
      );
    }
  } else if (restartBackendEnabled && publishedCount === 0) {
    console.log('\nNo published dataset changes detected; backend restart skipped.');
  }

  if (failed.length > 0) {
    failed.forEach((entry) => {
      console.log(`  - ${entry.refreshRunId}: ${entry.runStatus} (${entry.publicationOutcomeReason})`);
    });
    process.exitCode = 1;
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
