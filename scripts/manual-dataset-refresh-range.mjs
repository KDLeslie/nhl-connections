#!/usr/bin/env node
/* Purpose: Backfill UC-38 dataset refresh data for any inclusive UTC date range without waiting for scheduler ticks. */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createApp } from '../backend/src/api/server.js';
import { createCanonicalPlayerRecord } from '../backend/src/models/canonical-player-record.js';
import { normalizePlayerName } from '../backend/src/models/normalized-player-record.js';
import { createTeammateRelationshipRecord } from '../backend/src/models/teammate-relationship-record.js';

const TERMINAL_FAILURE_STATUSES = new Set(['failed_fetch', 'failed_integrity']);
const DEFAULT_BACKEND_SERVICE_NAME = 'backend';
const DEFAULT_COMPOSE_FILE_NAME = 'docker-compose.production.yml';
const DEFAULT_PERSIST_INTERMEDIATE_SNAPSHOTS = false;
const DEFAULT_SNAPSHOT_CHECKPOINT_INTERVAL = 30;
const DEFAULT_STALE_RUN_MS = 5 * 60 * 1000;
const DEFAULT_SYNC_NEO4J_EACH_PUBLISH = false;
const STALE_RUN_RECOVERY_REASON = 'stale_in_progress_run_recovered_by_manual_script';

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
    `  --stale-run-ms <ms> Mark in-progress runs stale after this age (default: ${DEFAULT_STALE_RUN_MS})`,
    '  --auto-recover-stale-run <true|false> Auto-fail stale in-progress runs (default: true)',
    `  --persist-intermediate-snapshots <true|false> Keep full candidate + superseded published snapshots during backfill (default: ${DEFAULT_PERSIST_INTERMEDIATE_SNAPSHOTS})`,
    `  --snapshot-checkpoint-interval <count> Persist a full published snapshot every N published days in lean mode (default: ${DEFAULT_SNAPSHOT_CHECKPOINT_INTERVAL})`,
    `  --sync-neo4j-each-publish <true|false> Sync Neo4j after every publish instead of once at the end (default: ${DEFAULT_SYNC_NEO4J_EACH_PUBLISH})`,
    '  --resolve-full-names <true|false> Enable extra landing-name enrichment + candidate repair (default: false)',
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

function parseNonNegativeInteger(value, fallback) {
  const parsed = Number.parseInt(String(value ?? ''), 10);
  return Number.isInteger(parsed) && parsed >= 0 ? parsed : fallback;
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

function normalizeOptionalDisplayName(value) {
  if (typeof value !== 'string') {
    return null;
  }

  const normalized = value.trim();
  return normalized.length > 0 ? normalized : null;
}

function resolveLocalizedText(value) {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }

  if (value && typeof value === 'object') {
    const keyedValue = ['default', 'en', 'fr']
      .map((key) => value?.[key])
      .find((candidate) => typeof candidate === 'string' && candidate.trim().length > 0);
    if (keyedValue) {
      return keyedValue.trim();
    }
  }

  return '';
}

function looksLikeInitialToken(token) {
  return /^[A-Z]\.?$/iu.test(String(token ?? '').trim());
}

function shouldResolveNameForPlayer(displayName, playerId = '') {
  const normalizedName = normalizeOptionalDisplayName(displayName);
  const normalizedPlayerId = String(playerId ?? '').trim();
  if (!normalizedName) {
    return true;
  }

  if (normalizedPlayerId && normalizedName === normalizedPlayerId) {
    return true;
  }

  const tokens = normalizedName.split(/\s+/u).filter(Boolean);
  if (tokens.length <= 1) {
    return true;
  }

  return tokens.some((token) => looksLikeInitialToken(token));
}

function isLikelyAuthoritativeDisplayName(displayName, playerId) {
  const normalized = normalizeOptionalDisplayName(displayName);
  if (!normalized) {
    return false;
  }

  if (normalized === String(playerId ?? '').trim()) {
    return false;
  }

  const tokens = normalized.split(/\s+/u).filter(Boolean);
  if (tokens.length < 2) {
    return false;
  }

  return !tokens.some((token) => looksLikeInitialToken(token));
}

function tokenizeDisplayName(displayName) {
  return String(displayName ?? '')
    .toLowerCase()
    .split(/\s+/u)
    .map((token) => token.replace(/[^a-z0-9]/giu, ''))
    .filter((token) => token.length > 1);
}

function areDisplayNamesCompatible(existingName, incomingName, playerId) {
  const normalizedExisting = normalizeOptionalDisplayName(existingName);
  const normalizedIncoming = normalizeOptionalDisplayName(incomingName);

  if (!normalizedExisting || !normalizedIncoming) {
    return true;
  }

  if (normalizedExisting === normalizedIncoming) {
    return true;
  }

  const normalizedPlayerId = String(playerId ?? '').trim();
  if (
    normalizedExisting === normalizedPlayerId ||
    normalizedIncoming === normalizedPlayerId
  ) {
    return true;
  }

  const incomingTokens = new Set(tokenizeDisplayName(normalizedIncoming));
  return tokenizeDisplayName(normalizedExisting).some((token) => incomingTokens.has(token));
}

function choosePreferredDisplayName(
  existingName,
  incomingName,
  playerId,
  { preferIncomingOnConflict = false } = {}
) {
  const normalizedExisting = normalizeOptionalDisplayName(existingName);
  const normalizedIncoming = normalizeOptionalDisplayName(incomingName);
  if (!normalizedIncoming) {
    return normalizedExisting;
  }

  if (!normalizedExisting) {
    return normalizedIncoming;
  }

  if (normalizedIncoming === normalizedExisting) {
    return normalizedIncoming;
  }

  const incomingLooksWeak = !isLikelyAuthoritativeDisplayName(normalizedIncoming, playerId);
  const existingLooksStrong = isLikelyAuthoritativeDisplayName(normalizedExisting, playerId);
  const incomingLooksStrong = !incomingLooksWeak;

  if (!areDisplayNamesCompatible(normalizedExisting, normalizedIncoming, playerId)) {
    if (preferIncomingOnConflict && incomingLooksStrong) {
      return normalizedIncoming;
    }
    return normalizedExisting;
  }

  if (incomingLooksWeak && existingLooksStrong) {
    return normalizedExisting;
  }

  if (existingLooksStrong && incomingLooksStrong) {
    return preferIncomingOnConflict ? normalizedIncoming : normalizedExisting;
  }

  return normalizedIncoming;
}

function resolvePlayerFullNameFromLandingPayload(payload) {
  const firstName = resolveLocalizedText(payload?.firstName ?? payload?.player?.firstName);
  const lastName = resolveLocalizedText(payload?.lastName ?? payload?.player?.lastName);
  const firstLastName = `${firstName} ${lastName}`.trim();
  const directName = resolveLocalizedText(payload?.fullName ?? payload?.name ?? payload?.player?.name);

  return choosePreferredDisplayName(directName, firstLastName, '');
}

function normalizeWebApiBaseUrl(value) {
  const normalized = String(value ?? '').trim().replace(/\/+$/u, '');
  return normalized.length > 0 ? normalized : 'https://api-web.nhle.com';
}

function createPlayerFullNameResolver({ requestTimeoutMs, webApiBaseUrl }) {
  const normalizedBaseUrl = normalizeWebApiBaseUrl(webApiBaseUrl);
  const timeoutMs = parsePositiveInteger(requestTimeoutMs, 10000);
  const cache = new Map();

  return async function resolvePlayerFullName(playerId) {
    const normalizedPlayerId = String(playerId ?? '').trim();
    if (normalizedPlayerId.length === 0) {
      return null;
    }

    if (cache.has(normalizedPlayerId)) {
      return cache.get(normalizedPlayerId);
    }

    const endpoint = `${normalizedBaseUrl}/v1/player/${encodeURIComponent(normalizedPlayerId)}/landing`;
    try {
      const response = await fetch(endpoint, {
        headers: {
          Accept: 'application/json'
        },
        signal: AbortSignal.timeout(timeoutMs)
      });

      if (!response.ok) {
        cache.set(normalizedPlayerId, null);
        return null;
      }

      const payload = await response.json();
      const resolvedName = normalizeOptionalDisplayName(resolvePlayerFullNameFromLandingPayload(payload));
      cache.set(normalizedPlayerId, resolvedName);
      return resolvedName;
    } catch {
      cache.set(normalizedPlayerId, null);
      return null;
    }
  };
}

async function resolveDisplayNamesForPlayerIds({
  concurrency = 12,
  playerIds,
  resolvePlayerFullName
}) {
  const uniquePlayerIds = [...new Set(
    playerIds
      .map((playerId) => String(playerId ?? '').trim())
      .filter((playerId) => playerId.length > 0)
  )];
  const displayNamesByPlayerId = new Map();

  if (uniquePlayerIds.length === 0) {
    return displayNamesByPlayerId;
  }

  let cursor = 0;
  const workerCount = Math.max(1, Math.min(concurrency, uniquePlayerIds.length));

  async function runWorker() {
    while (cursor < uniquePlayerIds.length) {
      const index = cursor;
      cursor += 1;
      const playerId = uniquePlayerIds[index];
      const resolvedName = await resolvePlayerFullName(playerId);
      displayNamesByPlayerId.set(playerId, resolvedName);
    }
  }

  await Promise.all(Array.from({ length: workerCount }, () => runWorker()));
  return displayNamesByPlayerId;
}

async function enrichSourceChangesWithFullNames({
  resolvePlayerFullName,
  sourceChanges
}) {
  if (!Array.isArray(sourceChanges) || sourceChanges.length === 0) {
    return {
      resolvedNameCount: 0,
      sourceChanges
    };
  }

  const bestKnownNamesByPlayerId = new Map();
  sourceChanges.forEach((record) => {
    const playerAId = String(record?.playerAId ?? '').trim();
    const playerBId = String(record?.playerBId ?? '').trim();
    if (playerAId) {
      bestKnownNamesByPlayerId.set(
        playerAId,
        choosePreferredDisplayName(
          bestKnownNamesByPlayerId.get(playerAId),
          record?.playerADisplayName ?? record?.playerAName,
          playerAId
        )
      );
    }
    if (playerBId) {
      bestKnownNamesByPlayerId.set(
        playerBId,
        choosePreferredDisplayName(
          bestKnownNamesByPlayerId.get(playerBId),
          record?.playerBDisplayName ?? record?.playerBName,
          playerBId
        )
      );
    }
  });

  const playerIdsNeedingLookup = Array.from(bestKnownNamesByPlayerId.entries())
    .filter(([playerId, displayName]) => shouldResolveNameForPlayer(displayName, playerId))
    .map(([playerId]) => playerId);

  const displayNamesByPlayerId = await resolveDisplayNamesForPlayerIds({
    playerIds: playerIdsNeedingLookup,
    resolvePlayerFullName
  });

  let resolvedNameCount = 0;
  const enrichedChanges = sourceChanges.map((record) => {
    const enriched = { ...record };
    const playerAId = String(record?.playerAId ?? '').trim();
    const playerBId = String(record?.playerBId ?? '').trim();

    const resolvedAName = playerAId ? displayNamesByPlayerId.get(playerAId) : null;
    const resolvedBName = playerBId ? displayNamesByPlayerId.get(playerBId) : null;

    const selectedAName = choosePreferredDisplayName(
      normalizeOptionalDisplayName(record?.playerADisplayName ?? record?.playerAName),
      resolvedAName,
      playerAId,
      {
        preferIncomingOnConflict: true
      }
    );
    const selectedBName = choosePreferredDisplayName(
      normalizeOptionalDisplayName(record?.playerBDisplayName ?? record?.playerBName),
      resolvedBName,
      playerBId,
      {
        preferIncomingOnConflict: true
      }
    );

    const normalizedCurrentAName = normalizeOptionalDisplayName(
      record?.playerADisplayName ?? record?.playerAName
    );
    const normalizedCurrentBName = normalizeOptionalDisplayName(
      record?.playerBDisplayName ?? record?.playerBName
    );

    if (selectedAName && selectedAName !== normalizedCurrentAName) {
      enriched.playerADisplayName = selectedAName;
      resolvedNameCount += 1;
    }
    if (selectedBName && selectedBName !== normalizedCurrentBName) {
      enriched.playerBDisplayName = selectedBName;
      resolvedNameCount += 1;
    }

    return enriched;
  });

  return {
    resolvedNameCount,
    sourceChanges: enrichedChanges
  };
}

function buildPreferredDisplayNamesByPlayerId(relationshipSnapshot) {
  const preferredNames = new Map();

  relationshipSnapshot.forEach((record) => {
    const pairs = [
      {
        playerId: String(record?.playerAId ?? '').trim(),
        displayName: record?.playerADisplayName
      },
      {
        playerId: String(record?.playerBId ?? '').trim(),
        displayName: record?.playerBDisplayName
      }
    ];

    pairs.forEach(({ playerId, displayName }) => {
      if (!playerId) {
        return;
      }
      preferredNames.set(
        playerId,
        choosePreferredDisplayName(preferredNames.get(playerId), displayName, playerId)
      );
    });
  });

  return preferredNames;
}

function propagatePreferredDisplayNames(relationshipSnapshot, preferredNamesByPlayerId) {
  let replacedNamesCount = 0;
  const nextSnapshot = relationshipSnapshot.map((record) => {
    const nextRecord = { ...record };
    const playerAId = String(record?.playerAId ?? '').trim();
    const playerBId = String(record?.playerBId ?? '').trim();
    const preferredAName = playerAId ? preferredNamesByPlayerId.get(playerAId) : null;
    const preferredBName = playerBId ? preferredNamesByPlayerId.get(playerBId) : null;

    const resolvedAName = choosePreferredDisplayName(record?.playerADisplayName, preferredAName, playerAId);
    const normalizedCurrentAName = normalizeOptionalDisplayName(record?.playerADisplayName);
    if (resolvedAName) {
      nextRecord.playerADisplayName = resolvedAName;
    } else {
      delete nextRecord.playerADisplayName;
    }
    if (resolvedAName !== normalizedCurrentAName) {
      replacedNamesCount += 1;
    }

    const resolvedBName = choosePreferredDisplayName(record?.playerBDisplayName, preferredBName, playerBId);
    const normalizedCurrentBName = normalizeOptionalDisplayName(record?.playerBDisplayName);
    if (resolvedBName) {
      nextRecord.playerBDisplayName = resolvedBName;
    } else {
      delete nextRecord.playerBDisplayName;
    }
    if (resolvedBName !== normalizedCurrentBName) {
      replacedNamesCount += 1;
    }

    return nextRecord;
  });

  return {
    relationshipSnapshot: nextSnapshot,
    replacedNamesCount
  };
}

function repairCandidateDisplayNames({
  candidateDataset,
  datasetVersionRepository
}) {
  if (!candidateDataset || !Array.isArray(candidateDataset.relationshipSnapshot)) {
    return {
      candidateDataset,
      repairedNameCount: 0
    };
  }

  const preferredNamesByPlayerId = buildPreferredDisplayNamesByPlayerId(
    candidateDataset.relationshipSnapshot
  );

  if (preferredNamesByPlayerId.size === 0) {
    return {
      candidateDataset,
      repairedNameCount: 0
    };
  }

  const {
    relationshipSnapshot,
    replacedNamesCount
  } = propagatePreferredDisplayNames(candidateDataset.relationshipSnapshot, preferredNamesByPlayerId);

  if (replacedNamesCount === 0) {
    return {
      candidateDataset,
      repairedNameCount: 0
    };
  }

  const updatedCandidateDataset = datasetVersionRepository.updateCandidateVersion(
    candidateDataset.candidateVersionId,
    {
      relationshipSnapshot
    }
  );

  return {
    candidateDataset: updatedCandidateDataset,
    repairedNameCount: replacedNamesCount
  };
}

function mapSnapshotRecordToRelationship({ datasetVersionId, occurredAt, snapshotRecord }) {
  return createTeammateRelationshipRecord({
    batchId: `refresh-publish::${datasetVersionId}`,
    lastQueryReadyAt: occurredAt,
    lastValidatedFromSourceAt: occurredAt,
    playerAId: snapshotRecord.playerAId,
    playerBId: snapshotRecord.playerBId,
    relationshipId: snapshotRecord.relationshipId,
    sourceSnapshotId: datasetVersionId,
    supportingGameId: snapshotRecord.supportingGameId,
    supportingGameType: snapshotRecord.supportingGameType,
    supportingSeasonLabel: snapshotRecord.supportingSeasonLabel,
    supportingTeamId: snapshotRecord.supportingTeamId
  });
}

async function syncPublishedDatasetToGraph({
  datasetVersion,
  playerRelationshipRepository
}) {
  const occurredAt = datasetVersion.publishedAt;
  const relationshipSnapshot = Array.isArray(datasetVersion.relationshipSnapshot)
    ? datasetVersion.relationshipSnapshot
    : [];
  const playersById = new Map();

  relationshipSnapshot.forEach((snapshotRecord) => {
    const pairs = [
      {
        canonicalPlayerId: snapshotRecord.playerAId,
        displayName: snapshotRecord.playerADisplayName
      },
      {
        canonicalPlayerId: snapshotRecord.playerBId,
        displayName: snapshotRecord.playerBDisplayName
      }
    ];

    pairs.forEach(({ canonicalPlayerId, displayName }) => {
      const playerId = String(canonicalPlayerId ?? '').trim();
      if (playerId.length === 0) {
        return;
      }

      playersById.set(
        playerId,
        choosePreferredDisplayName(
          playersById.get(playerId),
          displayName,
          playerId,
          { preferIncomingOnConflict: true }
        )
      );
    });
  });

  playersById.forEach((displayName, canonicalPlayerId) => {
    if (!displayName) {
      return;
    }

    const existingPlayer = playerRelationshipRepository.findCanonicalPlayer(canonicalPlayerId);
    const preferredDisplayName = choosePreferredDisplayName(
      existingPlayer?.displayName,
      displayName,
      canonicalPlayerId,
      { preferIncomingOnConflict: true }
    );
    if (!preferredDisplayName || existingPlayer?.displayName === preferredDisplayName) {
      return;
    }

    playerRelationshipRepository.upsertCanonicalPlayer(
      createCanonicalPlayerRecord({
        canonicalPlayerId,
        displayName: preferredDisplayName,
        lastGraphWriteAt: occurredAt,
        lastSourceUpdateAt: occurredAt,
        normalizedName: normalizePlayerName(preferredDisplayName),
        sourceAttributes: existingPlayer?.sourceAttributes ?? {},
        status: existingPlayer?.status ?? 'active'
      })
    );
  });

  playerRelationshipRepository.replaceActiveRelationships({
    occurredAt,
    relationshipRecords: relationshipSnapshot.map((snapshotRecord) =>
      mapSnapshotRecordToRelationship({
        datasetVersionId: datasetVersion.datasetVersionId,
        occurredAt,
        snapshotRecord
      })
    )
  });
  await playerRelationshipRepository.waitForIdle();
}

function createAppWithGraphSyncEnabled(graphSyncEnabled) {
  const priorValue = process.env.GRAPH_NEO4J_ENABLED;
  process.env.GRAPH_NEO4J_ENABLED = graphSyncEnabled ? 'true' : 'false';
  try {
    return createApp();
  } finally {
    if (typeof priorValue === 'undefined') {
      delete process.env.GRAPH_NEO4J_ENABLED;
    } else {
      process.env.GRAPH_NEO4J_ENABLED = priorValue;
    }
  }
}

function parseSnapshotJson(snapshot) {
  try {
    const parsed = JSON.parse(snapshot ?? '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function mapPublishedSnapshotRow(row) {
  if (!row) {
    return null;
  }

  return {
    datasetVersionId: row.dataset_version_id,
    publicationStatus: row.publication_status,
    publishedAt: row.published_at,
    publishedFromRefreshRunId: row.published_from_refresh_run_id,
    relationshipSnapshot: parseSnapshotJson(row.relationship_snapshot),
    sourceCutoffAt: row.source_cutoff_at,
    stalenessDeadlineAt: row.staleness_deadline_at
  };
}

function pruneBackfillSnapshotHistory({ db }) {
  const deleteCandidateVersions = db.prepare(`
    DELETE FROM dataset_refresh_candidate_versions
  `);
  const deleteSupersededPublishedVersions = db.prepare(`
    DELETE FROM dataset_refresh_published_versions
    WHERE is_current = 0
      AND (
        LENGTH(relationship_snapshot) <= 2
        OR dataset_version_id NOT IN (
          SELECT dataset_version_id
          FROM dataset_refresh_published_versions
          WHERE is_current = 0
            AND LENGTH(relationship_snapshot) > 2
          ORDER BY published_at DESC
          LIMIT 1
        )
      )
  `);
  const findLatestCheckpointSnapshot = db.prepare(`
    SELECT
      dataset_version_id,
      publication_status,
      published_at,
      published_from_refresh_run_id,
      relationship_snapshot,
      source_cutoff_at,
      staleness_deadline_at
    FROM dataset_refresh_published_versions
    WHERE LENGTH(relationship_snapshot) > 2
    ORDER BY published_at DESC
    LIMIT 1
  `);

  let latestCheckpoint = null;

  return db.transaction(() => {
    const candidateResult = deleteCandidateVersions.run();
    const publishedResult = deleteSupersededPublishedVersions.run();
    latestCheckpoint = mapPublishedSnapshotRow(findLatestCheckpointSnapshot.get());
    return {
      candidateVersionsDeleted: candidateResult.changes,
      latestCheckpoint,
      publishedVersionsDeleted: publishedResult.changes
    };
  })();
}

function enableLeanBackfillPersistence({
  db,
  datasetVersionRepository,
  snapshotCheckpointInterval
}) {
  const transientCandidateSnapshots = new Map();
  const originalCreateCandidateVersion =
    datasetVersionRepository.createCandidateVersion.bind(datasetVersionRepository);
  const originalGetCandidateVersion =
    datasetVersionRepository.getCandidateVersion.bind(datasetVersionRepository);
  const originalGetCurrentDataset =
    datasetVersionRepository.getCurrentDataset.bind(datasetVersionRepository);
  const originalGetCurrentDatasetOrThrow =
    datasetVersionRepository.getCurrentDatasetOrThrow.bind(datasetVersionRepository);
  const originalMarkCurrentDatasetAsLastKnownGood =
    datasetVersionRepository.markCurrentDatasetAsLastKnownGood.bind(datasetVersionRepository);
  const originalUpdateCandidateVersion =
    datasetVersionRepository.updateCandidateVersion.bind(datasetVersionRepository);
  const originalUpdatePublishedDataset =
    datasetVersionRepository.updatePublishedDataset.bind(datasetVersionRepository);
  const originalPublishCandidate =
    datasetVersionRepository.publishCandidate.bind(datasetVersionRepository);

  const startupPruneResult = pruneBackfillSnapshotHistory({ db });
  let publishedSinceCheckpoint = 0;
  let transientCurrentDataset = originalGetCurrentDatasetOrThrow();

  if (
    Array.isArray(transientCurrentDataset.relationshipSnapshot) &&
    transientCurrentDataset.relationshipSnapshot.length === 0 &&
    startupPruneResult.latestCheckpoint
  ) {
    transientCurrentDataset = startupPruneResult.latestCheckpoint;
  }

  function cloneDataset(dataset) {
    return dataset ? structuredClone(dataset) : null;
  }

  function flushCurrentSnapshotCheckpoint() {
    if (!transientCurrentDataset) {
      return null;
    }

    const flushedDataset = originalUpdatePublishedDataset(
      transientCurrentDataset.datasetVersionId,
      {
        relationshipSnapshot: transientCurrentDataset.relationshipSnapshot
      }
    );
    transientCurrentDataset = {
      ...flushedDataset,
      relationshipSnapshot: structuredClone(transientCurrentDataset.relationshipSnapshot)
    };
    publishedSinceCheckpoint = 0;
    pruneBackfillSnapshotHistory({ db });
    return cloneDataset(transientCurrentDataset);
  }

  datasetVersionRepository.getCurrentDataset = () => cloneDataset(transientCurrentDataset);
  datasetVersionRepository.getCurrentDatasetOrThrow = () => cloneDataset(transientCurrentDataset);

  datasetVersionRepository.createCandidateVersion = (input) => {
    const relationshipSnapshot = structuredClone(input.relationshipSnapshot ?? []);
    const persistedCandidateVersion = originalCreateCandidateVersion({
      ...input,
      relationshipSnapshot: []
    });
    transientCandidateSnapshots.set(
      persistedCandidateVersion.candidateVersionId,
      relationshipSnapshot
    );
    return {
      ...persistedCandidateVersion,
      relationshipSnapshot
    };
  };

  datasetVersionRepository.getCandidateVersion = (candidateVersionId) => {
    const persistedCandidateVersion = originalGetCandidateVersion(candidateVersionId);
    if (!persistedCandidateVersion) {
      return null;
    }

    const relationshipSnapshot = transientCandidateSnapshots.get(candidateVersionId) ?? [];
    return {
      ...persistedCandidateVersion,
      relationshipSnapshot: structuredClone(relationshipSnapshot)
    };
  };

  datasetVersionRepository.updateCandidateVersion = (candidateVersionId, changes) => {
    const currentSnapshot = transientCandidateSnapshots.get(candidateVersionId) ?? [];
    const nextSnapshot = structuredClone(
      changes.relationshipSnapshot ?? currentSnapshot
    );
    const persistedCandidateVersion = originalUpdateCandidateVersion(candidateVersionId, {
      ...changes,
      relationshipSnapshot: []
    });
    transientCandidateSnapshots.set(candidateVersionId, nextSnapshot);
    return {
      ...persistedCandidateVersion,
      relationshipSnapshot: nextSnapshot
    };
  };

  datasetVersionRepository.markCurrentDatasetAsLastKnownGood = () => {
    const persistedDataset = originalMarkCurrentDatasetAsLastKnownGood();
    transientCurrentDataset = {
      ...persistedDataset,
      relationshipSnapshot: structuredClone(transientCurrentDataset?.relationshipSnapshot ?? [])
    };
    return cloneDataset(transientCurrentDataset);
  };

  datasetVersionRepository.publishCandidate = (input) => {
    const relationshipSnapshot = Array.isArray(input.candidateRelationshipSnapshot)
      ? structuredClone(input.candidateRelationshipSnapshot)
      : structuredClone(transientCandidateSnapshots.get(input.candidateVersionId) ?? []);
    const shouldCheckpoint =
      snapshotCheckpointInterval <= 0 ||
      publishedSinceCheckpoint + 1 >= snapshotCheckpointInterval;
    const publishedDataset = originalPublishCandidate({
      ...input,
      candidateRelationshipSnapshot: shouldCheckpoint ? relationshipSnapshot : []
    });
    transientCandidateSnapshots.delete(input.candidateVersionId);
    transientCurrentDataset = {
      ...publishedDataset,
      relationshipSnapshot
    };
    if (shouldCheckpoint) {
      publishedSinceCheckpoint = 0;
    } else {
      publishedSinceCheckpoint += 1;
    }
    pruneBackfillSnapshotHistory({ db });
    return cloneDataset(transientCurrentDataset);
  };

  return {
    ...startupPruneResult,
    flushCurrentSnapshotCheckpoint,
    getCurrentDataset: () => cloneDataset(transientCurrentDataset),
    originalCurrentDataset: originalGetCurrentDataset()
  };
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

function formatDuration(milliseconds) {
  if (!Number.isFinite(milliseconds) || milliseconds < 0) {
    return 'unknown';
  }

  const totalSeconds = Math.floor(milliseconds / 1000);
  if (totalSeconds < 60) {
    return `${totalSeconds}s`;
  }

  const totalMinutes = Math.floor(totalSeconds / 60);
  const remainingSeconds = totalSeconds % 60;
  if (totalMinutes < 60) {
    return remainingSeconds > 0
      ? `${totalMinutes}m ${remainingSeconds}s`
      : `${totalMinutes}m`;
  }

  const totalHours = Math.floor(totalMinutes / 60);
  const remainingMinutes = totalMinutes % 60;
  return remainingMinutes > 0
    ? `${totalHours}h ${remainingMinutes}m`
    : `${totalHours}h`;
}

function getRunAgeMs(refreshRun, nowMs = Date.now()) {
  const startAtMs = Date.parse(refreshRun?.actualStartAt ?? '');
  if (!Number.isFinite(startAtMs)) {
    return null;
  }
  return Math.max(0, nowMs - startAtMs);
}

function formatInProgressRunDetail(refreshRun, nowMs = Date.now()) {
  if (!refreshRun) {
    return 'unknown-run';
  }

  const ageMs = getRunAgeMs(refreshRun, nowMs);
  return `${refreshRun.refreshRunId} (${refreshRun.runStatus}, age=${formatDuration(ageMs)})`;
}

function isStaleInProgressRun(refreshRun, staleRunMs, nowMs = Date.now()) {
  if (!refreshRun || staleRunMs <= 0) {
    return false;
  }

  const ageMs = getRunAgeMs(refreshRun, nowMs);
  return Number.isFinite(ageMs) && ageMs >= staleRunMs;
}

function recoverStaleInProgressRun({
  datasetVersionRepository,
  refreshRunRepository,
  staleRun
}) {
  const currentDataset = datasetVersionRepository.getCurrentDatasetOrThrow();
  return refreshRunRepository.updateRun(staleRun.refreshRunId, {
    activeDatasetStateAfterRun: 'last_known_good',
    activeDatasetVersionAfterRun: currentDataset.datasetVersionId,
    completedAt: new Date().toISOString(),
    failureReason: STALE_RUN_RECOVERY_REASON,
    publicationChanged: false,
    publicationOutcomeReason: STALE_RUN_RECOVERY_REASON,
    runStatus: 'failed_fetch'
  });
}

async function runWithProgress({ intervalMs = 15000, label, operation }) {
  const startedAt = Date.now();
  const ticker = setInterval(() => {
    const elapsedSeconds = Math.floor((Date.now() - startedAt) / 1000);
    console.log(`${label} ... still running (${elapsedSeconds}s elapsed)`);
  }, intervalMs);
  ticker.unref?.();

  try {
    return await operation();
  } finally {
    clearInterval(ticker);
  }
}

async function createRunWithRetry({
  autoRecoverStaleRun,
  datePart,
  datasetVersionRepository,
  refreshRunAuditService,
  refreshRunRepository,
  scheduledStartAt,
  sourceCutoffAt,
  maxWaitAttempts,
  staleRunMs,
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
      const nowMs = Date.now();
      const activeRun = isInProgress ? refreshRunAuditService.findInProgressRun() : null;

      if (
        isInProgress &&
        autoRecoverStaleRun &&
        isStaleInProgressRun(activeRun, staleRunMs, nowMs)
      ) {
        const staleRunDetail = formatInProgressRunDetail(activeRun, nowMs);
        try {
          recoverStaleInProgressRun({
            datasetVersionRepository,
            refreshRunRepository,
            staleRun: activeRun
          });
          console.log(`[${datePart}] recovered stale in-progress refresh run ${staleRunDetail}.`);
          continue;
        } catch (recoveryError) {
          if (attempt === 1 || attempt % 20 === 0) {
            const detail = recoveryError instanceof Error ? recoveryError.message : String(recoveryError);
            console.log(
              `[${datePart}] stale-run recovery failed for ${staleRunDetail}: ${detail}`
            );
          }
        }
      }

      if (!isInProgress || attempt >= maxWaitAttempts) {
        if (isInProgress) {
          const activeDetail = formatInProgressRunDetail(activeRun, nowMs);
          throw new Error(
            `Timed out waiting for active refresh run to finish after ${maxWaitAttempts} attempts: ${activeDetail}.`
          );
        }
        throw error;
      }

      if (attempt === 1 || attempt % 20 === 0) {
        const activeDetail = formatInProgressRunDetail(activeRun, nowMs);
        console.log(
          `[${datePart}] waiting for in-progress refresh run ${activeDetail} ` +
          `(attempt ${attempt}/${maxWaitAttempts}, retry in ${waitMs}ms)`
        );
      }

      await sleep(waitMs);
    }
  }

  throw new Error('Unable to create a refresh run.');
}

async function runOneDate({
  autoRecoverStaleRun,
  datePart,
  datasetVersionRepository,
  refreshRunRepository,
  resolvePlayerFullName,
  resolveFullNames,
  services,
  refreshRunAuditService,
  maxWaitAttempts,
  staleRunMs,
  waitMs
}) {
  const sourceWindowStartAt = formatStartOfDayIso(datePart);
  const sourceCutoffAt = formatEndOfDayIso(datePart);
  const sinceCutoffAt = toIsoOneMillisecondBefore(sourceWindowStartAt);
  const scheduledStartAt = new Date().toISOString();

  console.log(`[${datePart}] creating refresh run...`);
  const refreshRun = await createRunWithRetry({
    autoRecoverStaleRun,
    datePart,
    datasetVersionRepository,
    maxWaitAttempts,
    refreshRunAuditService,
    refreshRunRepository,
    scheduledStartAt,
    sourceCutoffAt,
    staleRunMs,
    waitMs
  });

  const refreshRunId = refreshRun.refreshRunId;
  console.log(`[${datePart}] refresh run created: ${refreshRunId}`);

  try {
    refreshRunAuditService.markRunStatus(refreshRunId, 'fetching');
    console.log(`[${datePart}] fetching source changes...`);
    const sourceChanges = await runWithProgress({
      label: `[${datePart}] fetch source changes`,
      operation: () =>
        services.refreshRetryPolicy.run(() =>
          services.sourceIngestionClient.fetchEligibleChanges({
            sinceCutoffAt,
            sourceCutoffAt
          })
        )
    });
    console.log(`[${datePart}] fetched ${sourceChanges.length} source change(s).`);

    if (sourceChanges.length === 0) {
      const completed = refreshRunAuditService.completeNoChangeRun(refreshRunId);
      return {
        publicationOutcomeReason: completed.publicationOutcomeReason,
        refreshRunId,
        resolvedNameCount: 0,
        runStatus: completed.runStatus,
        sourceChangeCount: 0
      };
    }

    refreshRunAuditService.markRunStatus(refreshRunId, 'validating');
    let resolvedNameCount = 0;
    let recordsForNormalization = sourceChanges;
    if (resolveFullNames) {
      console.log(`[${datePart}] enriching source names from landing endpoints...`);
      const enriched = await enrichSourceChangesWithFullNames({
        resolvePlayerFullName,
        sourceChanges
      });
      resolvedNameCount = enriched.resolvedNameCount;
      recordsForNormalization = enriched.sourceChanges;
      console.log(`[${datePart}] resolved ${resolvedNameCount} name override(s).`);
    }
    console.log(`[${datePart}] normalizing source records...`);
    const normalizedRecords = services.sourceNormalizationService.normalizeRecords(recordsForNormalization);
    console.log(`[${datePart}] normalized ${normalizedRecords.length} record(s).`);

    refreshRunAuditService.markRunStatus(refreshRunId, 'applying_updates');
    console.log(`[${datePart}] building candidate dataset...`);
    const candidateDataset = services.candidateDatasetService.createCandidateDataset({
      normalizedRecords,
      refreshRunId,
      sourceWindowEndAt: sourceCutoffAt,
      sourceWindowStartAt
    });
    let candidateForPublication = candidateDataset;
    let repairedNameCount = 0;
    if (resolveFullNames) {
      console.log(`[${datePart}] repairing candidate display-name consistency...`);
      const repaired = repairCandidateDisplayNames({
        candidateDataset,
        datasetVersionRepository
      });
      candidateForPublication = repaired.candidateDataset;
      repairedNameCount = repaired.repairedNameCount;
      console.log(`[${datePart}] repaired ${repairedNameCount} candidate name field(s).`);
    }

    refreshRunAuditService.markRunStatus(refreshRunId, 'quality_checking');
    console.log(`[${datePart}] publishing candidate dataset...`);
    const publishedDataset = await runWithProgress({
      label: `[${datePart}] publish candidate dataset`,
      operation: () => services.datasetPublicationService.publishCandidate({
        candidateVersion: candidateForPublication,
        refreshRunId,
        sourceCutoffAt
      })
    });
    console.log(`[${datePart}] publication completed: ${publishedDataset.datasetVersionId}`);

    const completed = refreshRunAuditService.completePublishedRun({
      publishedDataset,
      refreshRunId
    });

    return {
      activeDatasetVersionAfterRun: completed.activeDatasetVersionAfterRun,
      repairedNameCount,
      publicationOutcomeReason: completed.publicationOutcomeReason,
      refreshRunId,
      resolvedNameCount,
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
      resolvedNameCount: 0,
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
  const persistIntermediateSnapshots = parseBooleanOption(
    args.get('persist-intermediate-snapshots'),
    DEFAULT_PERSIST_INTERMEDIATE_SNAPSHOTS
  );
  const snapshotCheckpointInterval = parsePositiveInteger(
    args.get('snapshot-checkpoint-interval'),
    DEFAULT_SNAPSHOT_CHECKPOINT_INTERVAL
  );
  const staleRunMs = parseNonNegativeInteger(args.get('stale-run-ms'), DEFAULT_STALE_RUN_MS);
  const staleRunRecoveryEnabled = parseBooleanOption(args.get('auto-recover-stale-run'), true);
  const syncNeo4jEachPublish = parseBooleanOption(
    args.get('sync-neo4j-each-publish'),
    DEFAULT_SYNC_NEO4J_EACH_PUBLISH
  );
  const resolveFullNames = parseBooleanOption(args.get('resolve-full-names'), false);
  const allDays = [...iterateUtcDatePartsInclusive(startDate, endDate)];

  console.log(`Starting manual ingestion for ${allDays.length} day(s): ${startRaw} -> ${endRaw}`);
  console.log(`Env file: ${envFilePath}`);
  console.log(`SQLite path: ${resolvedSqlitePath}`);
  console.log(`Neo4j URI: ${resolvedNeo4jUri}`);
  console.log(
    `Backend refresh after publish: ${restartBackendEnabled ? `enabled (${backendServiceName})` : 'disabled'}`
  );
  const staleRecoveryText = staleRunRecoveryEnabled && staleRunMs > 0
    ? `enabled (threshold=${formatDuration(staleRunMs)})`
    : 'disabled';
  console.log(`Stale run recovery: ${staleRecoveryText}`);
  console.log('Mode: historical backfill (date-window ingestion independent of active cutoff)');
  console.log(
    `Snapshot persistence: ${persistIntermediateSnapshots ? 'full candidate + published history' : 'current published snapshot only'}`
  );
  if (!persistIntermediateSnapshots) {
    console.log(`Snapshot checkpoint interval: every ${snapshotCheckpointInterval} published day(s)`);
  }
  console.log(
    `Neo4j sync strategy: ${syncNeo4jEachPublish ? 'after every publish' : 'deferred until final sync'}`
  );
  console.log(`Extra full-name enrichment: ${resolveFullNames ? 'enabled' : 'disabled'}`);

  const app = createAppWithGraphSyncEnabled(syncNeo4jEachPublish);
  const services = app.locals.datasetRefreshContext.services;
  const datasetRefreshConfig = app.locals.datasetRefreshContext.config;
  const datasetVersionRepository = app.locals.datasetRefreshContext.repositories.datasetVersionRepository;
  const refreshRunRepository = app.locals.datasetRefreshContext.repositories.refreshRunRepository;
  const leanPersistencePruneResult = !persistIntermediateSnapshots
    ? enableLeanBackfillPersistence({
      db: app.locals.registrationContext.db,
      datasetVersionRepository,
      snapshotCheckpointInterval
    })
    : null;
  if (leanPersistencePruneResult) {
    console.log(
      `Lean backfill cleanup: removed ${leanPersistencePruneResult.candidateVersionsDeleted} candidate snapshot row(s) and ${leanPersistencePruneResult.publishedVersionsDeleted} superseded published snapshot row(s).`
    );
  }
  const resolvePlayerFullName = resolveFullNames
    ? createPlayerFullNameResolver({
      requestTimeoutMs: datasetRefreshConfig.apiRequestTimeoutMs,
      webApiBaseUrl: datasetRefreshConfig.webApiBaseUrl
    })
    : null;
  const refreshRunAuditService = services.refreshRunAuditService;

  let publishedCount = 0;
  let noChangeCount = 0;
  let finalNeo4jSyncSucceeded = syncNeo4jEachPublish;
  const failed = [];

  let processingError = null;
  try {
    for (const datePart of allDays) {
      process.stdout.write(`\n[${datePart}] processing ... `);
      const result = await runOneDate({
        autoRecoverStaleRun: staleRunRecoveryEnabled && staleRunMs > 0,
        datePart,
        datasetVersionRepository,
        maxWaitAttempts,
        refreshRunRepository,
        resolveFullNames,
        refreshRunAuditService,
        resolvePlayerFullName,
        services,
        staleRunMs,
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

      const repairedNamesText = result.repairedNameCount
        ? `, repairedNames=${result.repairedNameCount}`
        : '';
      const resolvedNamesText = result.resolvedNameCount
        ? `, resolvedNames=${result.resolvedNameCount}`
        : '';
      console.log(
        `${result.runStatus}, outcome=${result.publicationOutcomeReason}, sourceChanges=${result.sourceChangeCount}${resolvedNamesText}${repairedNamesText}`
      );
    }
  } catch (error) {
    processingError = error;
  }

  if (!syncNeo4jEachPublish && publishedCount > 0 && leanPersistencePruneResult?.flushCurrentSnapshotCheckpoint) {
    console.log('\nPreparing final SQLite snapshot checkpoint...');
    leanPersistencePruneResult.flushCurrentSnapshotCheckpoint();
  }

  await closeAppResources(app);

  if (processingError) {
    throw processingError;
  }

  console.log('\nSummary:');
  console.log(`  Published days: ${publishedCount}`);
  console.log(`  No-change days: ${noChangeCount}`);
  console.log(`  Failed days: ${failed.length}`);

  if (!syncNeo4jEachPublish && publishedCount > 0) {
    console.log('\nSyncing final published dataset to Neo4j...');
    const syncApp = createAppWithGraphSyncEnabled(true);
    try {
      const finalDataset = syncApp
        .locals
        .datasetRefreshContext
        .repositories
        .datasetVersionRepository
        .getCurrentDatasetOrThrow();
      await runWithProgress({
        label: '[final-sync] sync active dataset to Neo4j',
        operation: () =>
          syncPublishedDatasetToGraph({
            datasetVersion: finalDataset,
            playerRelationshipRepository: syncApp.locals.graphContext.repository
          })
      });
      finalNeo4jSyncSucceeded = true;
      console.log(`  Final Neo4j sync completed for ${finalDataset.datasetVersionId}.`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      console.log('  Warning: final Neo4j sync failed.');
      console.log(`  Detail: ${detail}`);
      process.exitCode = 1;
    } finally {
      await closeAppResources(syncApp);
    }
  }

  if (restartBackendEnabled && publishedCount > 0 && finalNeo4jSyncSucceeded) {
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
  } else if (restartBackendEnabled && publishedCount > 0 && !finalNeo4jSyncSucceeded) {
    console.log('\nBackend restart skipped because final Neo4j sync did not complete.');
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
