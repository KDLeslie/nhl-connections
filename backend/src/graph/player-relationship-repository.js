/* Purpose: Keep the authoritative UC-37 graph state in memory for gameplay and mirror it into Neo4j when enabled. */

import neo4j from 'neo4j-driver';
import { TEAMMATE_RELATIONSHIP_STATUSES } from '../models/teammate-relationship-record.js';
import { VALIDATION_READ_MODES } from '../models/relationship-update-batch.js';

function cloneRecord(record) {
  return record ? structuredClone(record) : null;
}

function cloneRecords(records) {
  return records.map((record) => cloneRecord(record));
}

function createRelationshipMap(records) {
  return new Map(records.map((record) => [
    record.relationshipId,
    cloneRecord(record)
  ]));
}

function omitUndefinedProperties(record) {
  return Object.fromEntries(
    Object.entries(record).filter(([, value]) => value !== undefined)
  );
}

function buildRelationshipStorageKey(record) {
  if (typeof record?.relationshipId === 'string' && record.relationshipId.trim().length > 0) {
    return record.relationshipId.trim();
  }

  return [
    String(record?.playerAId ?? '').trim(),
    String(record?.playerBId ?? '').trim(),
    String(record?.supportingTeamId ?? '').trim(),
    String(record?.supportingSeasonLabel ?? '').trim(),
    String(record?.supportingGameId ?? '').trim(),
    String(record?.supportingGameType ?? '').trim()
  ].join('::');
}

export function areEquivalentForReplacementPersistence(previousRecord, nextRecord) {
  if (!previousRecord || !nextRecord) {
    return false;
  }

  return (
    previousRecord.relationshipId === nextRecord.relationshipId &&
    previousRecord.playerAId === nextRecord.playerAId &&
    previousRecord.playerBId === nextRecord.playerBId &&
    previousRecord.relationshipStatus === nextRecord.relationshipStatus &&
    previousRecord.supportingGameId === nextRecord.supportingGameId &&
    previousRecord.supportingGameType === nextRecord.supportingGameType &&
    previousRecord.supportingSeasonLabel === nextRecord.supportingSeasonLabel &&
    previousRecord.supportingTeamId === nextRecord.supportingTeamId
  );
}

export function chunkRecords(records, chunkSize = 1000) {
  if (!Array.isArray(records) || records.length === 0) {
    return [];
  }

  const chunks = [];
  for (let offset = 0; offset < records.length; offset += chunkSize) {
    chunks.push(records.slice(offset, offset + chunkSize));
  }
  return chunks;
}

/* c8 ignore start */
function createHydratePersistentState({ canonicalPlayers, revisions, state }) {
  return function hydratePersistentState({
    canonicalPlayerRecords,
    queryReadyRelationshipRecords,
    relationshipRecords
  }) {
    canonicalPlayers.clear();
    canonicalPlayerRecords.forEach((record) => {
      canonicalPlayers.set(record.canonicalPlayerId, cloneRecord(record));
    });
    state.relationships = createRelationshipMap(relationshipRecords);
    state.queryReadySnapshot = new Map(
      queryReadyRelationshipRecords
        .map((record) => {
          const relationship = state.relationships.get(record.relationshipId);
          return relationship ? [record.relationshipId, relationship] : [record.relationshipId, cloneRecord(record)];
        })
    );
    revisions.canonicalPlayers += 1;
    revisions.relationships += 1;
  };
}
/* c8 ignore stop */

function createInMemoryRepository() {
  const canonicalPlayers = new Map();
  let cachedCanonicalPlayerIds = [];
  let cachedCanonicalPlayerIdsRevision = -1;
  const revisions = {
    canonicalPlayers: 0,
    relationships: 0
  };
  const state = {
    queryReadySnapshot: new Map(),
    relationships: new Map()
  };
  const hydratePersistentState = createHydratePersistentState({
    canonicalPlayers,
    revisions,
    state
  });

  function beginPersistentHydration() {
    canonicalPlayers.clear();
    cachedCanonicalPlayerIds = [];
    cachedCanonicalPlayerIdsRevision = -1;
    state.relationships = new Map();
    state.queryReadySnapshot = new Map();
  }

  function appendPersistentCanonicalPlayers(records) {
    records.forEach((record) => {
      canonicalPlayers.set(record.canonicalPlayerId, cloneRecord(record));
    });
  }

  function appendPersistentRelationships(records) {
    records.forEach(({ isInQueryReadySnapshot = false, relationshipRecord }) => {
      const relationship = cloneRecord(relationshipRecord);
      state.relationships.set(relationship.relationshipId, relationship);

      if (
        isInQueryReadySnapshot &&
        relationship.relationshipStatus === TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
      ) {
        state.queryReadySnapshot.set(relationship.relationshipId, relationship);
      }
    });
  }

  function finalizePersistentHydration() {
    revisions.canonicalPlayers += 1;
    revisions.relationships += 1;
  }

  function getRelationshipStore(readMode) {
    return readMode === VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
      ? state.queryReadySnapshot
      : state.relationships;
  }

  function readCanonicalPlayerIds() {
    if (cachedCanonicalPlayerIdsRevision !== revisions.canonicalPlayers) {
      cachedCanonicalPlayerIds = Array.from(canonicalPlayers.keys())
        .map((canonicalPlayerId) => canonicalPlayerId.trim())
        .filter((canonicalPlayerId) => canonicalPlayerId.length > 0)
        .sort((left, right) => left.localeCompare(right));
      cachedCanonicalPlayerIdsRevision = revisions.canonicalPlayers;
    }

    return cachedCanonicalPlayerIds;
  }

  return {
    appendPersistentCanonicalPlayers,
    appendPersistentRelationships,
    beginPersistentHydration,
    commitQueryReadySnapshot({ occurredAt }) {
      const queryReadySnapshot = new Map();

      state.relationships.forEach((relationship, relationshipId) => {
        if (relationship.relationshipStatus !== TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE) {
          return;
        }

        if (relationship.lastQueryReadyAt) {
          queryReadySnapshot.set(relationshipId, relationship);
          return;
        }

        const updatedRelationship = {
          ...relationship,
          lastQueryReadyAt: occurredAt
        };
        state.relationships.set(relationshipId, updatedRelationship);
        queryReadySnapshot.set(relationshipId, updatedRelationship);
      });

      state.queryReadySnapshot = queryReadySnapshot;
    },
    deactivateRelationshipsForPlayers({ activeRelationshipIds, occurredAt, playerIds, sourceSnapshotId }) {
      let changed = false;
      for (const [relationshipId, relationship] of state.relationships.entries()) {
        const touchesScopedPlayers =
          playerIds.has(relationship.playerAId) && playerIds.has(relationship.playerBId);
        const shouldDeactivate =
          touchesScopedPlayers &&
          relationship.relationshipStatus === TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE &&
          !activeRelationshipIds.has(relationshipId);

        if (shouldDeactivate) {
          state.relationships.set(relationshipId, {
            ...relationship,
            lastValidatedFromSourceAt: occurredAt,
            relationshipStatus: TEAMMATE_RELATIONSHIP_STATUSES.REMOVED_FROM_ACTIVE_USE,
            sourceSnapshotId: sourceSnapshotId ?? relationship.sourceSnapshotId
          });
          changed = true;
        }
      }

      if (changed) {
        revisions.relationships += 1;
      }
    },
    finalizePersistentHydration,
    findCanonicalPlayer(canonicalPlayerId) {
      return cloneRecord(canonicalPlayers.get(canonicalPlayerId) ?? null);
    },
    findRelationshipEvidence({ playerAId, playerBId, readMode }) {
      const matched = [];
      for (const relationship of getRelationshipStore(readMode).values()) {
        if (relationship.relationshipStatus !== TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE) {
          continue;
        }

        if (relationship.playerAId === playerAId && relationship.playerBId === playerBId) {
          matched.push(cloneRecord(relationship));
        }
      }

      return matched.sort((left, right) => left.relationshipId.localeCompare(right.relationshipId));
    },
    hydratePersistentState,
    listCanonicalPlayers() {
      return Array.from(canonicalPlayers.values())
        .map(cloneRecord)
        .sort((left, right) => left.canonicalPlayerId.localeCompare(right.canonicalPlayerId));
    },
    listTeammateIdsForPlayer({
      includeInactive = false,
      playerId,
      readMode = VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    } = {}) {
      const normalizedPlayerId =
        typeof playerId === 'string' && playerId.trim().length > 0
          ? playerId.trim()
          : null;
      if (!normalizedPlayerId) {
        return [];
      }

      const teammateIds = new Set();
      for (const relationship of getRelationshipStore(readMode).values()) {
        if (
          !includeInactive &&
          relationship.relationshipStatus !== TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
        ) {
          continue;
        }

        if (relationship.playerAId === normalizedPlayerId) {
          teammateIds.add(relationship.playerBId);
        } else if (relationship.playerBId === normalizedPlayerId) {
          teammateIds.add(relationship.playerAId);
        }
      }

      return [...teammateIds].sort((left, right) => left.localeCompare(right));
    },
    listTeamSeasonPairsForPlayer({
      includeInactive = false,
      playerId,
      readMode = VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    } = {}) {
      const normalizedPlayerId =
        typeof playerId === 'string' && playerId.trim().length > 0
          ? playerId.trim()
          : null;
      if (!normalizedPlayerId) {
        return [];
      }

      const uniquePairs = new Map();
      for (const relationship of getRelationshipStore(readMode).values()) {
        if (
          !includeInactive &&
          relationship.relationshipStatus !== TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
        ) {
          continue;
        }

        if (
          relationship.playerAId !== normalizedPlayerId &&
          relationship.playerBId !== normalizedPlayerId
        ) {
          continue;
        }

        const teamId =
          typeof relationship.supportingTeamId === 'string' &&
          relationship.supportingTeamId.trim().length > 0
            ? relationship.supportingTeamId.trim()
            : null;
        const seasonLabel =
          typeof relationship.supportingSeasonLabel === 'string' &&
          relationship.supportingSeasonLabel.trim().length > 0
            ? relationship.supportingSeasonLabel.trim()
            : null;
        if (!teamId || !seasonLabel) {
          continue;
        }

        const key = `${teamId}::${seasonLabel}`;
        if (uniquePairs.has(key)) {
          continue;
        }

        uniquePairs.set(key, {
          seasonLabel,
          teamId
        });
      }

      return [...uniquePairs.values()];
    },
    listTeamYearOptions({
      includeInactive = false,
      readMode = VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    } = {}) {
      const teamIds = new Set();
      const years = new Set();

      for (const relationship of getRelationshipStore(readMode).values()) {
        if (
          !includeInactive &&
          relationship.relationshipStatus !== TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
        ) {
          continue;
        }

        const teamId =
          typeof relationship.supportingTeamId === 'string' &&
          relationship.supportingTeamId.trim().length > 0
            ? relationship.supportingTeamId.trim()
            : null;
        const seasonLabel =
          typeof relationship.supportingSeasonLabel === 'string' &&
          relationship.supportingSeasonLabel.trim().length > 0
            ? relationship.supportingSeasonLabel.trim()
            : null;

        if (teamId) {
          teamIds.add(teamId);
        }

        if (seasonLabel) {
          const seasonYears = seasonLabel.match(/\d{4}/gu) ?? [];
          seasonYears.forEach((year) => {
            years.add(year);
          });
        }
      }

      return {
        teamIds: [...teamIds],
        years: [...years]
      };
    },
    listRelationships({
      includeInactive = false,
      readMode = VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    } = {}) {
      return Array.from(getRelationshipStore(readMode).values())
        .filter(
          (relationship) =>
            includeInactive ||
            relationship.relationshipStatus === TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE
        )
        .map(cloneRecord)
        .sort((left, right) => left.relationshipId.localeCompare(right.relationshipId));
    },
    markRelationshipsQueryReady({ relationshipIds, occurredAt }) {
      relationshipIds.forEach((relationshipId) => {
        const relationship = state.relationships.get(relationshipId);
        if (!relationship) {
          return;
        }

        state.relationships.set(relationshipId, {
          ...relationship,
          lastQueryReadyAt: occurredAt
        });
      });
      revisions.relationships += 1;
    },
    replaceActiveRelationships({ occurredAt, relationshipRecords }) {
      state.relationships = createRelationshipMap(
        relationshipRecords.map((relationshipRecord) => ({
          relationshipStatus:
            TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE,
          lastQueryReadyAt: occurredAt,
          ...omitUndefinedProperties(cloneRecord(relationshipRecord))
        }))
      );
      revisions.relationships += 1;
      this.commitQueryReadySnapshot({ occurredAt });
      return this.listRelationships();
    },
    upsertCanonicalPlayer(record) {
      canonicalPlayers.set(record.canonicalPlayerId, cloneRecord(record));
      revisions.canonicalPlayers += 1;
      return this.findCanonicalPlayer(record.canonicalPlayerId);
    },
    upsertTeammateRelationship(record) {
      const relationshipId = buildRelationshipStorageKey(record);
      const normalizedRecord = mapRelationshipToRecord({
        ...record,
        relationshipId
      });
      state.relationships.set(relationshipId, normalizedRecord);
      revisions.relationships += 1;
      return cloneRecord(state.relationships.get(relationshipId));
    },
    getSearchRevisions() {
      return {
        canonicalPlayersRevision: revisions.canonicalPlayers,
        relationshipsRevision: revisions.relationships
      };
    },
    getRandomCanonicalPlayerId({ randomIntImplementation } = {}) {
      const canonicalPlayerIds = readCanonicalPlayerIds();
      if (canonicalPlayerIds.length === 0) {
        return null;
      }

      if (canonicalPlayerIds.length === 1) {
        return canonicalPlayerIds[0];
      }

      const nextRandomIndex =
        typeof randomIntImplementation === 'function'
          ? randomIntImplementation(canonicalPlayerIds.length)
          : Math.floor(Math.random() * canonicalPlayerIds.length);
      const normalizedIndex =
        Number.isInteger(nextRandomIndex) &&
        nextRandomIndex >= 0 &&
        nextRandomIndex < canonicalPlayerIds.length
          ? nextRandomIndex
          : 0;
      return canonicalPlayerIds[normalizedIndex];
    }
  };
}

/* c8 ignore start */
function parseSourceAttributes(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return {};
  }

  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function serializeSourceAttributes(value) {
  return JSON.stringify(value && typeof value === 'object' ? value : {});
}

function buildRelationshipRecord(properties) {
  return {
    batchId: properties.batchId ?? null,
    lastQueryReadyAt: properties.lastQueryReadyAt ?? null,
    lastValidatedFromSourceAt: properties.lastValidatedFromSourceAt,
    playerAId: properties.playerAId,
    playerBId: properties.playerBId,
    relationshipId: properties.relationshipId,
    relationshipStatus: properties.relationshipStatus,
    sourceSnapshotId: properties.sourceSnapshotId,
    supportingGameId: properties.supportingGameId,
    supportingGameType: properties.supportingGameType,
    supportingSeasonLabel: properties.supportingSeasonLabel,
    supportingTeamId: properties.supportingTeamId
  };
}

function mapNodeToCanonicalPlayer(node) {
  return {
    canonicalPlayerId: String(node.canonicalPlayerId ?? '').trim(),
    displayName: String(node.displayName ?? '').trim(),
    lastGraphWriteAt: String(node.lastGraphWriteAt ?? '').trim(),
    lastSourceUpdateAt: String(node.lastSourceUpdateAt ?? '').trim(),
    normalizedName: String(node.normalizedName ?? '').trim(),
    sourceAttributes: parseSourceAttributes(node.sourceAttributesJson),
    status: String(node.status ?? 'active').trim()
  };
}

function mapRelationshipToRecord(record) {
  return buildRelationshipRecord({
    batchId: record.batchId ?? null,
    lastQueryReadyAt: record.lastQueryReadyAt ?? null,
    lastValidatedFromSourceAt: record.lastValidatedFromSourceAt,
    playerAId: record.playerAId,
    playerBId: record.playerBId,
    relationshipId: record.relationshipId,
    relationshipStatus:
      record.relationshipStatus ?? TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE,
    sourceSnapshotId: record.sourceSnapshotId,
    supportingGameId: record.supportingGameId,
    supportingGameType: record.supportingGameType,
    supportingSeasonLabel: record.supportingSeasonLabel,
    supportingTeamId: record.supportingTeamId
  });
}

function normalizePersistenceError(error) {
  return {
    code: error?.code ?? 'neo4j_persistence_error',
    message: error?.message ?? 'Neo4j persistence failed.'
  };
}

function shouldEnableNeo4j(config) {
  return config?.neo4jEnabled === true;
}

function createSessionRunner({ database, driver }) {
  return async function withSession(defaultAccessMode, work) {
    const session = driver.session({
      database,
      defaultAccessMode
    });

    try {
      return await work(session);
    } finally {
      await session.close();
    }
  };
}

function createConnectionTarget({ database, label, password, uri, username }) {
  const normalizedUri = typeof uri === 'string' ? uri.trim() : '';
  if (normalizedUri.length === 0) {
    return null;
  }

  return {
    database: typeof database === 'string' && database.trim().length > 0 ? database.trim() : 'neo4j',
    label,
    password: typeof password === 'string' && password.trim().length > 0 ? password : 'change_me',
    uri: normalizedUri,
    username: typeof username === 'string' && username.trim().length > 0 ? username.trim() : 'neo4j'
  };
}

function buildNeo4jConnectionTargets(config) {
  const primaryTarget = createConnectionTarget({
    database: config.neo4jDatabase,
    label: 'primary',
    password: config.neo4jPassword,
    uri: config.neo4jUri,
    username: config.neo4jUsername
  });

  const targets = primaryTarget ? [primaryTarget] : [];

  if (config.neo4jFallbackEnabled !== true) {
    return targets;
  }

  const fallbackTarget = createConnectionTarget({
    database: config.neo4jFallbackDatabase,
    label: 'fallback',
    password: config.neo4jFallbackPassword,
    uri: config.neo4jFallbackUri,
    username: config.neo4jFallbackUsername
  });

  if (!fallbackTarget) {
    return targets;
  }

  const isDuplicate =
    primaryTarget &&
    primaryTarget.uri === fallbackTarget.uri &&
    primaryTarget.database === fallbackTarget.database &&
    primaryTarget.username === fallbackTarget.username;

  if (!isDuplicate) {
    targets.push(fallbackTarget);
  }

  return targets;
}

function createNeo4jPersistence({ config, logger, memoryRepository }) {
  const enabled = shouldEnableNeo4j(config);
  const connectionTargets = buildNeo4jConnectionTargets(config);
  const HYDRATION_BATCH_SIZE = 1000;
  const state = {
    enabled,
    lastError: null,
    pendingWrites: 0,
    status: enabled ? 'initializing' : 'disabled'
  };

  if (!enabled) {
    return {
      close: async () => {},
      enqueue() {},
      getState() {
        return cloneRecord(state);
      },
      writeCanonicalPlayer() {},
      writeRelationships() {},
      writeQueryReadySnapshot() {},
      writeQueryReadyTimestamps() {},
      writeRelationship() {},
      writeRelationshipReplacement() {},
      writeRelationshipStatusChanges() {},
      waitForIdle: async () => {}
    };
  }

  let driver = null;
  let withSession = async () => {
    throw new Error('Neo4j persistence is not connected.');
  };

  async function ensureSchema(withSessionImplementation) {
    await withSessionImplementation(neo4j.session.WRITE, (session) =>
      session.run(
        `CREATE CONSTRAINT canonical_player_id IF NOT EXISTS
         FOR (player:CanonicalPlayer)
         REQUIRE player.canonicalPlayerId IS UNIQUE`
      )
    );
  }

  async function loadSnapshot(withSessionImplementation) {
    memoryRepository.beginPersistentHydration();

    let lastCanonicalPlayerId = '';
    while (true) {
      const canonicalPlayers = await withSessionImplementation(neo4j.session.READ, async (session) => {
        const result = await session.run(
          `MATCH (player:CanonicalPlayer)
           WHERE player.canonicalPlayerId > $lastCanonicalPlayerId
           RETURN player
           ORDER BY player.canonicalPlayerId
           LIMIT $limit`,
          {
            lastCanonicalPlayerId,
            limit: neo4j.int(HYDRATION_BATCH_SIZE)
          }
        );

        return result.records.map((record) => mapNodeToCanonicalPlayer(record.get('player').properties));
      });

      if (canonicalPlayers.length === 0) {
        break;
      }

      memoryRepository.appendPersistentCanonicalPlayers(canonicalPlayers);
      lastCanonicalPlayerId = canonicalPlayers.at(-1).canonicalPlayerId;
    }

    let lastRelationshipId = '';
    while (true) {
      const relationships = await withSessionImplementation(neo4j.session.READ, async (session) => {
        const result = await session.run(
          `MATCH (playerA:CanonicalPlayer)-[relationship:TEAMMATE]->(playerB:CanonicalPlayer)
           WHERE relationship.relationshipId > $lastRelationshipId
           RETURN playerA.canonicalPlayerId AS playerAId,
                  playerB.canonicalPlayerId AS playerBId,
                  relationship
           ORDER BY relationship.relationshipId
           LIMIT $limit`,
          {
            lastRelationshipId,
            limit: neo4j.int(HYDRATION_BATCH_SIZE)
          }
        );

        return result.records.map((record) => ({
          isInQueryReadySnapshot: record.get('relationship').properties.isInQueryReadySnapshot === true,
          relationshipRecord: mapRelationshipToRecord({
            ...record.get('relationship').properties,
            playerAId: String(record.get('playerAId')).trim(),
            playerBId: String(record.get('playerBId')).trim()
          })
        }));
      });

      if (relationships.length === 0) {
        break;
      }

      memoryRepository.appendPersistentRelationships(relationships);
      lastRelationshipId = relationships.at(-1).relationshipRecord.relationshipId;
    }

    memoryRepository.finalizePersistentHydration();
  }

  const readyPromise = (async () => {
    const connectionErrors = [];

    for (const target of connectionTargets) {
      const candidateDriver = neo4j.driver(
        target.uri,
        neo4j.auth.basic(target.username, target.password)
      );
      const candidateSessionRunner = createSessionRunner({
        database: target.database,
        driver: candidateDriver
      });

      try {
        await ensureSchema(candidateSessionRunner);
        await loadSnapshot(candidateSessionRunner);
        driver = candidateDriver;
        withSession = candidateSessionRunner;
        state.status = 'ready';
        if (target.label === 'fallback') {
          logger?.error?.(
            `Neo4j primary connection failed; using fallback target "${target.uri}" for persistence.`
          );
        }
        return;
      } catch (error) {
        await candidateDriver.close().catch(() => {});
        const normalizedError = normalizePersistenceError(error);
        connectionErrors.push({
          ...normalizedError,
          target: target.label,
          uri: target.uri
        });
        logger?.error?.(
          `Neo4j persistence connection failed for ${target.label} target "${target.uri}": ${normalizedError.message}`
        );
      }
    }

    state.lastError = {
      code: 'neo4j_persistence_unavailable',
      connectionErrors,
      message: 'Unable to connect to any configured Neo4j persistence target.'
    };
    state.status = 'error';
    throw new Error(state.lastError.message);
  })();

  let writeQueue = readyPromise;

  function queueWrite(label, work) {
    state.pendingWrites += 1;
    state.status = state.status === 'initializing' ? 'initializing' : 'syncing';
    writeQueue = writeQueue.then(async () => {
      await work();
      state.pendingWrites -= 1;
      state.status = state.pendingWrites === 0 ? 'ready' : 'syncing';
    }).catch((error) => {
      state.pendingWrites -= 1;
      state.lastError = {
        ...normalizePersistenceError(error),
        operation: label
      };
      state.status = 'error';
      logger?.error?.(`Neo4j persistence failed during ${label}: ${error.message}`);
      throw error;
    });
  }

  return {
    async close() {
      await Promise.allSettled([writeQueue]);
      if (driver) {
        await driver.close();
      }
    },
    enqueue(label, work) {
      queueWrite(label, work);
    },
    getState() {
      return cloneRecord(state);
    },
    waitForIdle() {
      return writeQueue;
    },
    writeCanonicalPlayer(record) {
      queueWrite('upsertCanonicalPlayer', async () => {
        await withSession(neo4j.session.WRITE, (session) =>
          session.run(
            `MERGE (player:CanonicalPlayer {canonicalPlayerId: $canonicalPlayerId})
             SET player.displayName = $displayName,
                 player.lastGraphWriteAt = $lastGraphWriteAt,
                 player.lastSourceUpdateAt = $lastSourceUpdateAt,
                 player.normalizedName = $normalizedName,
                 player.sourceAttributesJson = $sourceAttributesJson,
                 player.status = $status`,
            {
              canonicalPlayerId: record.canonicalPlayerId,
              displayName: record.displayName,
              lastGraphWriteAt: record.lastGraphWriteAt,
              lastSourceUpdateAt: record.lastSourceUpdateAt,
              normalizedName: record.normalizedName,
              sourceAttributesJson: serializeSourceAttributes(record.sourceAttributes),
              status: record.status
            }
          )
        );
      });
    },
    writeQueryReadySnapshot(occurredAt) {
      queueWrite('commitQueryReadySnapshot', async () => {
        await withSession(neo4j.session.WRITE, async (session) => {
          await session.run(
            `MATCH ()-[relationship:TEAMMATE]->()
             WHERE relationship.isInQueryReadySnapshot = true
             REMOVE relationship.isInQueryReadySnapshot`
          );

          await session.run(
            `MATCH ()-[relationship:TEAMMATE]->()
             WHERE relationship.relationshipStatus = $activeStatus
             SET relationship.isInQueryReadySnapshot = true,
                 relationship.lastQueryReadyAt = coalesce(relationship.lastQueryReadyAt, $occurredAt)`,
            {
              activeStatus: TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE,
              occurredAt
            }
          );
        });
      });
    },
    writeQueryReadyTimestamps({ occurredAt, relationshipIds }) {
      if (relationshipIds.length === 0) {
        return;
      }

      queueWrite('markRelationshipsQueryReady', async () => {
        await withSession(neo4j.session.WRITE, (session) =>
          session.run(
            `MATCH ()-[relationship:TEAMMATE]->()
             WHERE relationship.relationshipId IN $relationshipIds
             SET relationship.lastQueryReadyAt = $occurredAt`,
            {
              occurredAt,
              relationshipIds
            }
          )
        );
      });
    },
    writeRelationship(record) {
      queueWrite('upsertTeammateRelationship', async () => {
        await withSession(neo4j.session.WRITE, (session) =>
          session.run(
            `MERGE (playerA:CanonicalPlayer {canonicalPlayerId: $playerAId})
             ON CREATE SET playerA.displayName = $playerAId,
                           playerA.lastGraphWriteAt = $lastValidatedFromSourceAt,
                           playerA.lastSourceUpdateAt = $lastValidatedFromSourceAt,
                           playerA.normalizedName = toLower($playerAId),
                           playerA.sourceAttributesJson = '{}',
                           playerA.status = 'active'
             SET playerA.lastGraphWriteAt = $lastValidatedFromSourceAt
             MERGE (playerB:CanonicalPlayer {canonicalPlayerId: $playerBId})
             ON CREATE SET playerB.displayName = $playerBId,
                           playerB.lastGraphWriteAt = $lastValidatedFromSourceAt,
                           playerB.lastSourceUpdateAt = $lastValidatedFromSourceAt,
                           playerB.normalizedName = toLower($playerBId),
                           playerB.sourceAttributesJson = '{}',
                           playerB.status = 'active'
             SET playerB.lastGraphWriteAt = $lastValidatedFromSourceAt
             MERGE (playerA)-[relationship:TEAMMATE {relationshipId: $relationshipId}]->(playerB)
             SET relationship.batchId = $batchId,
                 relationship.isInQueryReadySnapshot = false,
                 relationship.lastQueryReadyAt = $lastQueryReadyAt,
                 relationship.lastValidatedFromSourceAt = $lastValidatedFromSourceAt,
                 relationship.relationshipStatus = $relationshipStatus,
                 relationship.sourceSnapshotId = $sourceSnapshotId,
                 relationship.supportingGameId = $supportingGameId,
                 relationship.supportingGameType = $supportingGameType,
                 relationship.supportingSeasonLabel = $supportingSeasonLabel,
                 relationship.supportingTeamId = $supportingTeamId`,
            {
              batchId: record.batchId,
              lastQueryReadyAt: record.lastQueryReadyAt,
              lastValidatedFromSourceAt: record.lastValidatedFromSourceAt,
              playerAId: record.playerAId,
              playerBId: record.playerBId,
              relationshipId: record.relationshipId,
              relationshipStatus: record.relationshipStatus,
              sourceSnapshotId: record.sourceSnapshotId,
              supportingGameId: record.supportingGameId,
              supportingGameType: record.supportingGameType,
              supportingSeasonLabel: record.supportingSeasonLabel,
              supportingTeamId: record.supportingTeamId
            }
          )
        );
      });
    },
    writeRelationships(records) {
      if (!Array.isArray(records) || records.length === 0) {
        return;
      }

      queueWrite('upsertTeammateRelationships', async () => {
        await withSession(neo4j.session.WRITE, async (session) => {
          for (const recordChunk of chunkRecords(records)) {
            await session.run(
              `UNWIND $relationshipRecords AS row
               MERGE (playerA:CanonicalPlayer {canonicalPlayerId: row.playerAId})
               ON CREATE SET playerA.displayName = row.playerAId,
                             playerA.lastGraphWriteAt = row.lastValidatedFromSourceAt,
                             playerA.lastSourceUpdateAt = row.lastValidatedFromSourceAt,
                             playerA.normalizedName = toLower(row.playerAId),
                             playerA.sourceAttributesJson = '{}',
                             playerA.status = 'active'
               SET playerA.lastGraphWriteAt = row.lastValidatedFromSourceAt
               MERGE (playerB:CanonicalPlayer {canonicalPlayerId: row.playerBId})
               ON CREATE SET playerB.displayName = row.playerBId,
                             playerB.lastGraphWriteAt = row.lastValidatedFromSourceAt,
                             playerB.lastSourceUpdateAt = row.lastValidatedFromSourceAt,
                             playerB.normalizedName = toLower(row.playerBId),
                             playerB.sourceAttributesJson = '{}',
                             playerB.status = 'active'
               SET playerB.lastGraphWriteAt = row.lastValidatedFromSourceAt
               MERGE (playerA)-[relationship:TEAMMATE {relationshipId: row.relationshipId}]->(playerB)
               SET relationship.batchId = row.batchId,
                   relationship.isInQueryReadySnapshot = false,
                   relationship.lastQueryReadyAt = row.lastQueryReadyAt,
                   relationship.lastValidatedFromSourceAt = row.lastValidatedFromSourceAt,
                   relationship.relationshipStatus = row.relationshipStatus,
                   relationship.sourceSnapshotId = row.sourceSnapshotId,
                   relationship.supportingGameId = row.supportingGameId,
                   relationship.supportingGameType = row.supportingGameType,
                   relationship.supportingSeasonLabel = row.supportingSeasonLabel,
                   relationship.supportingTeamId = row.supportingTeamId`,
              {
                relationshipRecords: recordChunk
              }
            );
          }
        });
      });
    },
    writeRelationshipReplacement({ occurredAt, relationshipRecords, removedRelationshipIds = [] }) {
      queueWrite('replaceActiveRelationships', async () => {
        await withSession(neo4j.session.WRITE, async (session) => {
          for (const relationshipIdChunk of chunkRecords(removedRelationshipIds)) {
            await session.run(
              `MATCH ()-[relationship:TEAMMATE]->()
               WHERE relationship.relationshipId IN $relationshipIds
               DELETE relationship`,
              {
                relationshipIds: relationshipIdChunk
              }
            );
          }

          if (relationshipRecords.length === 0) {
            return;
          }

          for (const relationshipRecordChunk of chunkRecords(relationshipRecords)) {
            await session.run(
              `UNWIND $relationshipRecords AS row
               MERGE (playerA:CanonicalPlayer {canonicalPlayerId: row.playerAId})
               ON CREATE SET playerA.displayName = row.playerAId,
                             playerA.lastGraphWriteAt = $occurredAt,
                             playerA.lastSourceUpdateAt = $occurredAt,
                             playerA.normalizedName = toLower(row.playerAId),
                             playerA.sourceAttributesJson = '{}',
                             playerA.status = 'active'
               SET playerA.lastGraphWriteAt = $occurredAt
               MERGE (playerB:CanonicalPlayer {canonicalPlayerId: row.playerBId})
               ON CREATE SET playerB.displayName = row.playerBId,
                             playerB.lastGraphWriteAt = $occurredAt,
                             playerB.lastSourceUpdateAt = $occurredAt,
                             playerB.normalizedName = toLower(row.playerBId),
                             playerB.sourceAttributesJson = '{}',
                             playerB.status = 'active'
               SET playerB.lastGraphWriteAt = $occurredAt
               MERGE (playerA)-[relationship:TEAMMATE {relationshipId: row.relationshipId}]->(playerB)
               SET relationship.batchId = row.batchId,
                   relationship.isInQueryReadySnapshot = true,
                   relationship.lastQueryReadyAt = row.lastQueryReadyAt,
                   relationship.lastValidatedFromSourceAt = row.lastValidatedFromSourceAt,
                   relationship.relationshipStatus = row.relationshipStatus,
                   relationship.sourceSnapshotId = row.sourceSnapshotId,
                   relationship.supportingGameId = row.supportingGameId,
                   relationship.supportingGameType = row.supportingGameType,
                   relationship.supportingSeasonLabel = row.supportingSeasonLabel,
                   relationship.supportingTeamId = row.supportingTeamId`,
              {
                occurredAt,
                relationshipRecords: relationshipRecordChunk
              }
            );
          }
        });
      });
    },
    writeRelationshipStatusChanges({ activeRelationshipIds, occurredAt, playerIds, sourceSnapshotId }) {
      queueWrite('deactivateRelationshipsForPlayers', async () => {
        await withSession(neo4j.session.WRITE, (session) =>
          session.run(
            `MATCH (playerA:CanonicalPlayer)-[relationship:TEAMMATE]->(playerB:CanonicalPlayer)
             WHERE playerA.canonicalPlayerId IN $playerIds
               AND playerB.canonicalPlayerId IN $playerIds
               AND relationship.relationshipStatus = $activeStatus
               AND NOT relationship.relationshipId IN $activeRelationshipIds
             SET relationship.lastValidatedFromSourceAt = $occurredAt,
                 relationship.relationshipStatus = $removedStatus,
                 relationship.sourceSnapshotId = $sourceSnapshotId`,
            {
              activeRelationshipIds: [...activeRelationshipIds],
              activeStatus: TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE,
              occurredAt,
              playerIds: [...playerIds],
              removedStatus: TEAMMATE_RELATIONSHIP_STATUSES.REMOVED_FROM_ACTIVE_USE,
              sourceSnapshotId
            }
          )
        );
      });
    }
  };
}
/* c8 ignore stop */

/**
 * Create the player-relationship repository.
 * @param {{
 *   config?: {
 *     neo4jDatabase?: string,
 *     neo4jEnabled?: boolean,
 *     neo4jFallbackDatabase?: string,
 *     neo4jFallbackEnabled?: boolean,
 *     neo4jFallbackPassword?: string,
 *     neo4jFallbackUri?: string,
 *     neo4jFallbackUsername?: string,
 *     neo4jPassword?: string,
 *     neo4jUri?: string,
 *     neo4jUsername?: string
 *   },
 *   logger?: Pick<Console, 'error'>
 * }} options
 */
export function createPlayerRelationshipRepository({ config = {}, logger = console } = {}) {
  const memoryRepository = createInMemoryRepository();
  const neo4jPersistence = createNeo4jPersistence({
    config,
    logger,
    memoryRepository
  });

  return {
    close: neo4jPersistence.close,
    commitQueryReadySnapshot({ occurredAt }) {
      memoryRepository.commitQueryReadySnapshot({ occurredAt });
      neo4jPersistence.writeQueryReadySnapshot(occurredAt);
    },
    deactivateRelationshipsForPlayers({ activeRelationshipIds, occurredAt, playerIds, sourceSnapshotId }) {
      memoryRepository.deactivateRelationshipsForPlayers({
        activeRelationshipIds,
        occurredAt,
        playerIds,
        sourceSnapshotId
      });
      neo4jPersistence.writeRelationshipStatusChanges({
        activeRelationshipIds,
        occurredAt,
        playerIds,
        sourceSnapshotId
      });
    },
    findCanonicalPlayer(canonicalPlayerId) {
      return memoryRepository.findCanonicalPlayer(canonicalPlayerId);
    },
    findRelationshipEvidence({ playerAId, playerBId, readMode }) {
      return memoryRepository.findRelationshipEvidence({
        playerAId,
        playerBId,
        readMode
      });
    },
    getPersistenceState() {
      return neo4jPersistence.getState();
    },
    getSearchRevisions() {
      return memoryRepository.getSearchRevisions();
    },
    getRandomCanonicalPlayerId(options) {
      /* c8 ignore next 3 */
      if (typeof memoryRepository.getRandomCanonicalPlayerId !== 'function') {
        return null;
      }

      return memoryRepository.getRandomCanonicalPlayerId(options);
    },
    listCanonicalPlayers() {
      return memoryRepository.listCanonicalPlayers();
    },
    listTeammateIdsForPlayer(options) {
      return memoryRepository.listTeammateIdsForPlayer(options);
    },
    listTeamSeasonPairsForPlayer(options) {
      /* c8 ignore next 3 */
      if (typeof memoryRepository.listTeamSeasonPairsForPlayer !== 'function') {
        return [];
      }

      return memoryRepository.listTeamSeasonPairsForPlayer(options);
    },
    listTeamYearOptions(options) {
      /* c8 ignore next 6 */
      if (typeof memoryRepository.listTeamYearOptions !== 'function') {
        return {
          teamIds: [],
          years: []
        };
      }

      return memoryRepository.listTeamYearOptions(options);
    },
    listRelationships(options) {
      return memoryRepository.listRelationships(options);
    },
    markRelationshipsQueryReady({ relationshipIds, occurredAt }) {
      memoryRepository.markRelationshipsQueryReady({
        relationshipIds,
        occurredAt
      });
      neo4jPersistence.writeQueryReadyTimestamps({
        occurredAt,
        relationshipIds
      });
    },
    replaceActiveRelationships({ occurredAt, relationshipRecords }) {
      const previousByRelationshipId = new Map(
        memoryRepository
          .listRelationships()
          .map((relationshipRecord) => [relationshipRecord.relationshipId, relationshipRecord])
      );

      const replaced = memoryRepository.replaceActiveRelationships({
        occurredAt,
        relationshipRecords
      });

      const nextByRelationshipId = new Map(
        replaced.map((relationshipRecord) => [relationshipRecord.relationshipId, relationshipRecord])
      );

      const removedRelationshipIds = [];
      previousByRelationshipId.forEach((_, relationshipId) => {
        if (!nextByRelationshipId.has(relationshipId)) {
          removedRelationshipIds.push(relationshipId);
        }
      });

      const upsertRelationshipRecords = [];
      replaced.forEach((relationshipRecord) => {
        const previousRecord = previousByRelationshipId.get(relationshipRecord.relationshipId);
        if (!previousRecord ||
          !areEquivalentForReplacementPersistence(previousRecord, relationshipRecord)) {
          upsertRelationshipRecords.push(relationshipRecord);
        }
      });

      neo4jPersistence.writeRelationshipReplacement({
        occurredAt,
        relationshipRecords: cloneRecords(upsertRelationshipRecords),
        removedRelationshipIds
      });
      return replaced;
    },
    upsertCanonicalPlayer(record) {
      const player = memoryRepository.upsertCanonicalPlayer(record);
      neo4jPersistence.writeCanonicalPlayer(player);
      return player;
    },
    upsertTeammateRelationship(record) {
      const relationship = memoryRepository.upsertTeammateRelationship(record);
      neo4jPersistence.writeRelationship(relationship);
      return relationship;
    },
    upsertTeammateRelationships(records) {
      if (!Array.isArray(records) || records.length === 0) {
        return [];
      }

      const storedRelationships = records.map((record) =>
        memoryRepository.upsertTeammateRelationship(record)
      );
      neo4jPersistence.writeRelationships(cloneRecords(storedRelationships));
      return storedRelationships;
    },
    waitForIdle: neo4jPersistence.waitForIdle
  };
}
