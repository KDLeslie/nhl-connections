/* Purpose: Cover UC-37 graph-maintenance models, services, routes, and branch behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import neo4j from 'neo4j-driver';
import { getGraphMaintenanceConfig } from '../../src/config/graph-maintenance-config.js';
import {
  createCanonicalPlayerRecord,
  CANONICAL_PLAYER_STATUSES
} from '../../src/models/canonical-player-record.js';
import {
  createFailedRelationshipRecord,
  markFailedRelationshipManualInterventionRequired,
  markFailedRelationshipResolved,
  markFailedRelationshipRetrying
} from '../../src/models/failed-relationship-record.js';
import {
  createIndexingLagIncident,
  markIndexingLagMitigating,
  resolveIndexingLagIncident
} from '../../src/models/indexing-lag-incident.js';
import {
  createNormalizedPlayerRecord,
  createNormalizedPlayerRecordFromApi,
  normalizePlayerName
} from '../../src/models/normalized-player-record.js';
import {
  createNormalizedRelationshipEvidenceRecord,
  createNormalizedRelationshipEvidenceRecordFromApi,
  formatSeasonLabel,
  normalizeSupportingGameType
} from '../../src/models/normalized-relationship-evidence-record.js';
import {
  BATCH_PROCESSING_STATUSES,
  VALIDATION_READ_MODES,
  createBatchStatusView,
  createRelationshipUpdateBatch
} from '../../src/models/relationship-update-batch.js';
import {
  TEAMMATE_RELATIONSHIP_STATUSES,
  createOrderedPlayerPair,
  createRelationshipId,
  createTeammateRelationshipRecord
} from '../../src/models/teammate-relationship-record.js';
import { createPlayerRelationshipRepository } from '../../src/graph/player-relationship-repository.js';
import { createGraphIndexMonitorJob } from '../../src/jobs/graph-index-monitor-job.js';
import { createRelationshipRecoveryJob } from '../../src/jobs/relationship-recovery-job.js';
import { createCanonicalPlayerIdentityResolutionService } from '../../src/services/canonical-player-identity-resolution-service.js';
import { createGraphIngestionService } from '../../src/services/graph-ingestion-service.js';
import { createGraphMaintenanceObservabilityService } from '../../src/services/graph-maintenance-observability-service.js';
import { createGraphMaintenanceRequestValidator } from '../../src/services/graph-maintenance-request-validator.js';
import { createGraphRecoveryService } from '../../src/services/graph-recovery-service.js';
import { createPlayerRelationshipQueryService } from '../../src/validation/player-relationship-query-service.js';
import {
  adminHeaders,
  backendServiceHeaders,
  createConflictRelationshipBatch,
  createFailureRelationshipBatch,
  createLagRelationshipBatch,
  createValidRelationshipBatch
} from '../helpers/graph-fixtures.js';
import {
  getGraphIngestionBatchStatus,
  getValidationPlayerRelationship,
  postGraphIngestionBatch,
  postGraphRetryFailures,
  startTestServer
} from '../helpers/http.js';
import { createTestApp } from '../helpers/test-app.js';

function createClock(isoTimestamp = '2026-03-14T19:00:00.000Z') {
  return {
    now() {
      return new Date(isoTimestamp);
    }
  };
}

function createGraphServices(testControls = {}) {
  const clock = createClock();
  const config = {
    indexLagThresholdMinutes: 5,
    recoveryMaxAttempts: 3
  };
  const repository = createPlayerRelationshipRepository();
  const observability = createGraphMaintenanceObservabilityService();
  const identityResolutionService = createCanonicalPlayerIdentityResolutionService();
  const ingestionService = createGraphIngestionService({
    clock,
    config,
    graphMaintenanceObservabilityService: observability,
    identityResolutionService,
    playerRelationshipRepository: repository,
    testControls
  });
  const recoveryService = createGraphRecoveryService({
    clock,
    graphIngestionService: ingestionService,
    graphMaintenanceObservabilityService: observability,
    playerRelationshipRepository: repository,
    testControls
  });
  const queryService = createPlayerRelationshipQueryService({
    graphIngestionService: ingestionService,
    playerRelationshipRepository: repository
  });

  return {
    clock,
    config,
    identityResolutionService,
    ingestionService,
    observability,
    queryService,
    recoveryService,
    repository
  };
}

test('graph maintenance config reads defaults and parses explicit environment overrides', () => {
  const originalEnv = {
    GRAPH_INDEX_LAG_THRESHOLD_MINUTES: process.env.GRAPH_INDEX_LAG_THRESHOLD_MINUTES,
    GRAPH_NEO4J_DATABASE: process.env.GRAPH_NEO4J_DATABASE,
    GRAPH_NEO4J_ENABLED: process.env.GRAPH_NEO4J_ENABLED,
    GRAPH_NEO4J_FALLBACK_DATABASE: process.env.GRAPH_NEO4J_FALLBACK_DATABASE,
    GRAPH_NEO4J_FALLBACK_ENABLED: process.env.GRAPH_NEO4J_FALLBACK_ENABLED,
    GRAPH_NEO4J_FALLBACK_PASSWORD: process.env.GRAPH_NEO4J_FALLBACK_PASSWORD,
    GRAPH_NEO4J_FALLBACK_URI: process.env.GRAPH_NEO4J_FALLBACK_URI,
    GRAPH_NEO4J_FALLBACK_USERNAME: process.env.GRAPH_NEO4J_FALLBACK_USERNAME,
    GRAPH_NEO4J_PASSWORD: process.env.GRAPH_NEO4J_PASSWORD,
    GRAPH_NEO4J_URI: process.env.GRAPH_NEO4J_URI,
    GRAPH_NEO4J_USERNAME: process.env.GRAPH_NEO4J_USERNAME,
    GRAPH_RECOVERY_MAX_ATTEMPTS: process.env.GRAPH_RECOVERY_MAX_ATTEMPTS
  };

  try {
    delete process.env.GRAPH_INDEX_LAG_THRESHOLD_MINUTES;
    delete process.env.GRAPH_NEO4J_DATABASE;
    delete process.env.GRAPH_NEO4J_ENABLED;
    delete process.env.GRAPH_NEO4J_FALLBACK_DATABASE;
    delete process.env.GRAPH_NEO4J_FALLBACK_ENABLED;
    delete process.env.GRAPH_NEO4J_FALLBACK_PASSWORD;
    delete process.env.GRAPH_NEO4J_FALLBACK_URI;
    delete process.env.GRAPH_NEO4J_FALLBACK_USERNAME;
    delete process.env.GRAPH_RECOVERY_MAX_ATTEMPTS;
    delete process.env.GRAPH_NEO4J_URI;
    delete process.env.GRAPH_NEO4J_USERNAME;
    delete process.env.GRAPH_NEO4J_PASSWORD;

    assert.deepEqual(getGraphMaintenanceConfig(), {
      indexLagThresholdMinutes: 5,
      neo4jDatabase: 'neo4j',
      neo4jEnabled: false,
      neo4jFallbackDatabase: 'neo4j',
      neo4jFallbackEnabled: true,
      neo4jFallbackPassword: 'change_me',
      neo4jFallbackUri: 'neo4j://localhost:7687',
      neo4jFallbackUsername: 'neo4j',
      neo4jPassword: 'change_me',
      neo4jUri: 'neo4j://localhost:7687',
      neo4jUsername: 'neo4j',
      recoveryMaxAttempts: 3
    });

    process.env.GRAPH_INDEX_LAG_THRESHOLD_MINUTES = '8';
    process.env.GRAPH_NEO4J_DATABASE = 'player-graph';
    process.env.GRAPH_NEO4J_ENABLED = 'true';
    process.env.GRAPH_NEO4J_FALLBACK_DATABASE = 'local-graph';
    process.env.GRAPH_NEO4J_FALLBACK_ENABLED = 'false';
    process.env.GRAPH_NEO4J_FALLBACK_PASSWORD = 'local-pass';
    process.env.GRAPH_NEO4J_FALLBACK_URI = 'neo4j://localhost:8687';
    process.env.GRAPH_NEO4J_FALLBACK_USERNAME = 'local-user';
    process.env.GRAPH_RECOVERY_MAX_ATTEMPTS = '4';
    process.env.GRAPH_NEO4J_URI = 'neo4j://graph.example:7687';
    process.env.GRAPH_NEO4J_USERNAME = 'graph-user';
    process.env.GRAPH_NEO4J_PASSWORD = 'graph-pass';

    assert.deepEqual(getGraphMaintenanceConfig(), {
      indexLagThresholdMinutes: 8,
      neo4jDatabase: 'player-graph',
      neo4jEnabled: true,
      neo4jFallbackDatabase: 'local-graph',
      neo4jFallbackEnabled: false,
      neo4jFallbackPassword: 'local-pass',
      neo4jFallbackUri: 'neo4j://localhost:8687',
      neo4jFallbackUsername: 'local-user',
      neo4jPassword: 'graph-pass',
      neo4jUri: 'neo4j://graph.example:7687',
      neo4jUsername: 'graph-user',
      recoveryMaxAttempts: 4
    });
  } finally {
    Object.entries(originalEnv).forEach(([key, value]) => {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    });
  }
});

test('graph model helpers normalize NHL API shapes and reject invalid identity or evidence input', () => {
  assert.equal(normalizePlayerName('  Connor   McDavid  '), 'connor mcdavid');
  assert.throws(() => normalizePlayerName(''), /displayName must be a non-empty string/u);

  assert.deepEqual(
    createNormalizedPlayerRecord({
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      normalizedName: 'CONNOR MCDAVID'
    }),
    {
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      normalizedName: 'connor mcdavid',
      sourceAttributes: {}
    }
  );

  assert.deepEqual(
    createNormalizedPlayerRecordFromApi({
      player: {
        name: {
          default: 'Connor McDavid'
        },
        playerId: 8478402,
        position: 'C',
        sweaterNumber: 97,
        teamAbbrev: 'EDM'
      }
    }),
    {
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      normalizedName: 'connor mcdavid',
      sourceAttributes: {
        currentTeamAbbrev: 'EDM',
        currentTeamId: null,
        isActive: true,
        position: 'C',
        sweaterNumber: 97
      }
    }
  );

  assert.deepEqual(
    createNormalizedPlayerRecordFromApi({
      player: {
        playerId: 8477934
      },
      playerDetails: {
        currentTeamAbbrev: 'EDM',
        currentTeamId: 22,
        firstName: {
          default: 'Leon'
        },
        isActive: false,
        lastName: {
          default: 'Draisaitl'
        },
        position: 'L',
        sweaterNumber: 29
      }
    }),
    {
      canonicalPlayerId: '8477934',
      displayName: 'Leon Draisaitl',
      normalizedName: 'leon draisaitl',
      sourceAttributes: {
        currentTeamAbbrev: 'EDM',
        currentTeamId: 22,
        isActive: false,
        position: 'L',
        sweaterNumber: 29
      }
    }
  );

  assert.throws(
    () => createNormalizedPlayerRecordFromApi({ player: { playerId: 1 } }),
    /could not be derived/u
  );
  assert.throws(
    () =>
      createNormalizedPlayerRecordFromApi({
        player: {
          name: {
            default: 'Unnamed Prospect'
          }
        }
      }),
    /canonicalPlayerId must be a non-empty string/u
  );
  assert.deepEqual(
    createNormalizedPlayerRecordFromApi({
      player: {
        currentTeamAbbrev: 'EDM',
        currentTeamId: 22
      },
      playerDetails: {
        firstName: {
          default: 'Ryan'
        },
        lastName: {
          default: 'Nugent-Hopkins'
        },
        playerId: 8476454
      }
    }).sourceAttributes,
    {
      currentTeamAbbrev: 'EDM',
      currentTeamId: 22,
      isActive: true,
      position: null,
      sweaterNumber: null
    }
  );
  assert.equal(
    createNormalizedPlayerRecordFromApi({
      player: {
        playerId: 8475786,
        teamId: 22
      },
      playerDetails: {
        currentTeamAbbrev: 'EDM',
        firstName: {
          default: 'Zach'
        },
        lastName: {
          default: 'Hyman'
        },
        position: 'L'
      }
    }).sourceAttributes.position,
    'L'
  );
  assert.deepEqual(
    createNormalizedPlayerRecordFromApi({
      player: {
        name: {
          default: 'Depth Forward'
        },
        playerId: 8479999
      }
    }).sourceAttributes,
    {
      currentTeamAbbrev: null,
      currentTeamId: null,
      isActive: true,
      position: null,
      sweaterNumber: null
    }
  );
  assert.equal(
    createNormalizedPlayerRecordFromApi({
      player: {
        name: {
          default: '   '
        },
        playerId: 8480000
      },
      playerDetails: {
        firstName: {
          default: 'Stuart'
        },
        lastName: {
          default: 'Skinner'
        }
      }
    }).displayName,
    'Stuart Skinner'
  );
  assert.equal(
    createNormalizedPlayerRecordFromApi({
      player: {
        name: {
          default: 'C. McDavid'
        },
        playerId: 8478402
      },
      playerDetails: {
        firstName: {
          default: 'Connor'
        },
        lastName: {
          default: 'McDavid'
        }
      }
    }).displayName,
    'Connor McDavid'
  );

  assert.equal(normalizeSupportingGameType(2), 'regular_season');
  assert.equal(normalizeSupportingGameType('3'), 'playoff');
  assert.throws(() => normalizeSupportingGameType('1'), /regular_season or playoff/u);
  assert.equal(formatSeasonLabel(20252026), '2025-2026');
  assert.equal(formatSeasonLabel('2025-2026'), '2025-2026');
  assert.throws(() => formatSeasonLabel(''), /supportingSeasonLabel must be a non-empty string/u);
  assert.throws(
    () => formatSeasonLabel(undefined),
    /supportingSeasonLabel must be a non-empty string/u
  );

  assert.deepEqual(
    createNormalizedRelationshipEvidenceRecordFromApi({
      game: {
        gameDate: '2026-03-13',
        gameId: 2025021042,
        gameType: 2,
        season: 20252026
      },
      playerAId: '8475786',
      playerBId: '8483512',
      team: {
        abbrev: 'EDM',
        id: 22
      }
    }),
    {
      playerAId: '8475786',
      playerBId: '8483512',
      sourceAttributes: {
        gameDate: '2026-03-13',
        originalApiGameTypeId: 2,
        teamAbbrev: 'EDM'
      },
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    }
  );
  assert.deepEqual(
    createNormalizedRelationshipEvidenceRecordFromApi({
      game: {
        gameDate: '2026-03-10',
        gameTypeId: 3,
        id: 2025021023,
        seasonId: 20252026
      },
      playerAId: '8475786',
      playerBId: '8476454',
      team: {
        teamAbbrev: 'EDM',
        teamId: 22
      }
    }).supportingGameType,
    'playoff'
  );
  assert.deepEqual(
    createNormalizedRelationshipEvidenceRecordFromApi({
      game: {
        gameTypeId: 2,
        id: 2025021111,
        seasonId: 20252026
      },
      playerAId: '8478402',
      playerBId: '8477934',
      team: {
        teamId: 22
      }
    }).sourceAttributes,
    {
      gameDate: null,
      originalApiGameTypeId: 2,
      teamAbbrev: null
    }
  );
  assert.throws(
    () =>
      createNormalizedRelationshipEvidenceRecordFromApi({
        game: {
          id: 2025021112,
          seasonId: 20252026
        },
        playerAId: '8478402',
        playerBId: '8477934',
        team: {
          teamId: 22
        }
      }),
    /regular_season or playoff/u
  );
  assert.throws(
    () =>
      createNormalizedRelationshipEvidenceRecordFromApi({
        game: {
          gameType: 2,
          season: 20252026
        },
        playerAId: '8478402',
        playerBId: '8477934',
        team: {
          id: 22
        }
      }),
    /supportingGameId must be a non-empty string/u
  );
  assert.throws(
    () =>
      createNormalizedRelationshipEvidenceRecordFromApi({
        game: {
          gameId: 2025021113,
          gameType: 2,
          season: 20252026
        },
        playerAId: '8478402',
        playerBId: '8477934',
        team: {}
      }),
    /supportingTeamId must be a non-empty string/u
  );

  assert.throws(
    () =>
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: '8478402',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }),
    /must reference distinct players/u
  );
  assert.throws(
    () =>
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: '8477934',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: ''
      }),
    /supportingTeamId must be a non-empty string/u
  );
});

test('graph batch, lag, failure, player, and teammate models expose stable lifecycle data', () => {
  const failedRecord = createFailedRelationshipRecord({
    affectedPlayerIds: ['8478402', '8477934'],
    batchId: 'batch-1',
    failedRecordId: 'failed-1',
    failureReason: 'graph_write_failed',
    relationshipRecord: {
      supportingGameId: '2025021042'
    }
  });

  assert.equal(markFailedRelationshipRetrying(failedRecord, '2026-03-14T19:00:00.000Z').retryStatus, 'retrying');
  assert.equal(markFailedRelationshipResolved(failedRecord, '2026-03-14T19:01:00.000Z').retryStatus, 'resolved');
  assert.equal(
    markFailedRelationshipManualInterventionRequired(
      failedRecord,
      '2026-03-14T19:02:00.000Z'
    ).retryStatus,
    'manual_intervention_required'
  );

  assert.deepEqual(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      lastGraphWriteAt: '2026-03-14T19:00:00.000Z',
      lastSourceUpdateAt: '2026-03-14T19:00:00.000Z',
      normalizedName: 'connor mcdavid',
      status: CANONICAL_PLAYER_STATUSES.ACTIVE
    }).status,
    'active'
  );
  assert.throws(
    () =>
      createCanonicalPlayerRecord({
        canonicalPlayerId: '',
        displayName: 'Connor McDavid',
        lastGraphWriteAt: '2026-03-14T19:00:00.000Z',
        lastSourceUpdateAt: '2026-03-14T19:00:00.000Z',
        normalizedName: 'connor mcdavid'
      }),
    /canonicalPlayerId must be a non-empty string/u
  );
  assert.throws(
    () =>
      createFailedRelationshipRecord({
        affectedPlayerIds: [],
        batchId: 'batch-1',
        failedRecordId: 'failed-1',
        failureReason: 'graph_write_failed'
      }),
    /affectedPlayerIds must include at least one player identifier/u
  );
  assert.throws(
    () =>
      createFailedRelationshipRecord({
        affectedPlayerIds: ['8478402'],
        batchId: '',
        failedRecordId: 'failed-1',
        failureReason: 'graph_write_failed'
      }),
    /batchId must be a non-empty string/u
  );
  assert.throws(
    () =>
      createIndexingLagIncident({
        batchId: '',
        detectedAt: '2026-03-14T19:00:00.000Z'
      }),
    /batchId must be a non-empty string/u
  );

  assert.deepEqual(createOrderedPlayerPair('8478402', '8477934'), ['8477934', '8478402']);
  assert.equal(
    createRelationshipId({
      playerAId: '8478402',
      playerBId: '8477934',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    }),
    '8477934::8478402::22::2025-2026::2025021042::regular_season'
  );

  const relationship = createTeammateRelationshipRecord({
    batchId: 'batch-1',
    lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
    playerAId: '8478402',
    playerBId: '8477934',
    sourceSnapshotId: 'snapshot-1',
    supportingGameId: '2025021042',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  });

  assert.equal(relationship.relationshipStatus, TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE);
  assert.equal(
    createTeammateRelationshipRecord({
      lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
      playerAId: '8478402',
      playerBId: '8477934',
      sourceSnapshotId: 'snapshot-1',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    }).batchId,
    null
  );
  assert.throws(
    () =>
      createTeammateRelationshipRecord({
        batchId: 'batch-1',
        lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
        playerAId: '8478402',
        playerBId: '8478402',
        sourceSnapshotId: 'snapshot-1',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }),
    /distinct player identities/u
  );
  assert.throws(
    () =>
      createTeammateRelationshipRecord({
        batchId: 'batch-1',
        lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
        playerAId: '8478402',
        playerBId: '8477934',
        sourceSnapshotId: 'snapshot-1',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: ''
      }),
    /supportingTeamId must be a non-empty string/u
  );

  const lagIncident = createIndexingLagIncident({
    batchId: 'batch-lag',
    detectedAt: '2026-03-14T19:00:00.000Z'
  });
  assert.equal(markIndexingLagMitigating(lagIncident).incidentStatus, 'mitigating');
  assert.equal(resolveIndexingLagIncident(lagIncident, '2026-03-14T19:05:00.000Z').incidentStatus, 'resolved');
  assert.equal(
    createFailedRelationshipRecord({
      affectedPlayerIds: ['8478402'],
      batchId: 'batch-1',
      failedRecordId: 'failed-2',
      failureReason: 'graph_write_failed'
    }).relationshipRecord,
    null
  );

  const batch = createRelationshipUpdateBatch({
    batchId: 'batch-1',
    receivedAt: '2026-03-14T19:00:00.000Z',
    sourceSnapshotId: 'snapshot-1',
    submittedRecordCount: 2
  });
  batch.failedRecords = [failedRecord];
  batch.failedRecordCount = 1;
  batch.processingStatus = BATCH_PROCESSING_STATUSES.AWAITING_RECOVERY;

  assert.equal(
    createBatchStatusView(batch, {
      lagThresholdMinutes: 5,
      validationReadMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    }).failedRecords[0].failedRecordId,
    'failed-1'
  );
  assert.throws(
    () =>
      createRelationshipUpdateBatch({
        batchId: '',
        receivedAt: '2026-03-14T19:00:00.000Z',
        sourceSnapshotId: 'snapshot-1',
        submittedRecordCount: 1
      }),
    /batchId must be a non-empty string/u
  );
  assert.throws(
    () =>
      createRelationshipUpdateBatch({
        batchId: 'batch-1',
        receivedAt: '2026-03-14T19:00:00.000Z',
        sourceSnapshotId: 'snapshot-1',
        submittedRecordCount: -1
      }),
    /non-negative integer/u
  );
});

test('repository and observability services keep current and query-ready graph state separate', () => {
  const repository = createPlayerRelationshipRepository();
  const observability = createGraphMaintenanceObservabilityService();
  assert.deepEqual(repository.getPersistenceState(), {
    enabled: false,
    lastError: null,
    pendingWrites: 0,
    status: 'disabled'
  });
  assert.equal(repository.findCanonicalPlayer('missing-player'), null);
  const player = createCanonicalPlayerRecord({
    canonicalPlayerId: '8478402',
    displayName: 'Connor McDavid',
    lastGraphWriteAt: '2026-03-14T19:00:00.000Z',
    lastSourceUpdateAt: '2026-03-14T19:00:00.000Z',
    normalizedName: 'connor mcdavid'
  });
  const firstRelationship = createTeammateRelationshipRecord({
    batchId: 'batch-1',
    lastQueryReadyAt: '2026-03-14T18:59:00.000Z',
    lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
    playerAId: '8478402',
    playerBId: '8477934',
    sourceSnapshotId: 'snapshot-1',
    supportingGameId: '2025021042',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  });
  const replacementRelationship = createTeammateRelationshipRecord({
    batchId: 'batch-2',
    lastValidatedFromSourceAt: '2026-03-14T19:10:00.000Z',
    playerAId: '8475786',
    playerBId: '8483512',
    sourceSnapshotId: 'snapshot-2',
    supportingGameId: '2025020986',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  });

  repository.upsertCanonicalPlayer(player);
  repository.upsertTeammateRelationship(firstRelationship);
  repository.markRelationshipsQueryReady({
    occurredAt: '2026-03-14T19:00:00.000Z',
    relationshipIds: [firstRelationship.relationshipId, 'missing-relationship']
  });
  repository.commitQueryReadySnapshot({
    occurredAt: '2026-03-14T19:00:00.000Z'
  });
  repository.upsertTeammateRelationship(replacementRelationship);
  repository.deactivateRelationshipsForPlayers({
    activeRelationshipIds: new Set([replacementRelationship.relationshipId]),
    occurredAt: '2026-03-14T19:10:00.000Z',
    playerIds: new Set(['8475786', '8483512', '8477934', '8478402']),
    sourceSnapshotId: undefined
  });

  assert.equal(repository.findCanonicalPlayer('8478402')?.displayName, 'Connor McDavid');
  assert.equal(repository.listCanonicalPlayers().length, 1);
  assert.equal(
    repository.listRelationships({
      includeInactive: true,
      readMode: VALIDATION_READ_MODES.CURRENT_QUERY_READY_STATE
    }).length,
    2
  );
  assert.equal(
    repository.listRelationships({
      readMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
    }).length,
    1
  );
  assert.equal(
    repository.findRelationshipEvidence({
      playerAId: '8477934',
      playerBId: '8478402',
      readMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
    }).length,
    1
  );

  const presetSnapshotRepository = createPlayerRelationshipRepository();
  presetSnapshotRepository.upsertTeammateRelationship(firstRelationship);
  presetSnapshotRepository.commitQueryReadySnapshot({
    occurredAt: '2026-03-14T19:00:00.000Z'
  });
  assert.equal(
    presetSnapshotRepository.listRelationships({
      readMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
    })[0].lastQueryReadyAt,
    '2026-03-14T18:59:00.000Z'
  );
  const inferredSnapshotRepository = createPlayerRelationshipRepository();
  inferredSnapshotRepository.upsertTeammateRelationship(replacementRelationship);
  inferredSnapshotRepository.commitQueryReadySnapshot({
    occurredAt: '2026-03-14T19:10:00.000Z'
  });
  assert.equal(
    inferredSnapshotRepository.listRelationships({
      readMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
    })[0].lastQueryReadyAt,
    '2026-03-14T19:10:00.000Z'
  );

  observability.recordBatchAccepted({ batchId: 'batch-1' });
  observability.recordLagIncidentOpened({ batchId: 'batch-lag' });
  observability.recordManualInterventionRequired({ batchId: 'batch-1' });
  assert.equal(observability.listEvents().length >= 3, true);
  assert.equal(observability.listAlerts().length, 2);
  observability.reset();
  assert.deepEqual(observability.listEvents(), []);
  assert.deepEqual(observability.listAlerts(), []);
});

test('repository teammate upsert derives storage keys from fallback field values when relationshipId is blank', () => {
  const repository = createPlayerRelationshipRepository();

  const fallbackStored = repository.upsertTeammateRelationship({
    playerAId: null,
    playerBId: undefined,
    relationshipId: '   ',
    supportingGameId: null,
    supportingGameType: undefined,
    supportingSeasonLabel: null,
    supportingTeamId: undefined
  });

  assert.equal(fallbackStored.relationshipId, '::::::::::');
  assert.equal(repository.listRelationships({ includeInactive: true }).length, 1);
});

test('repository bulk teammate upsert returns early for nullish or empty input', () => {
  const repository = createPlayerRelationshipRepository();

  assert.deepEqual(repository.upsertTeammateRelationships(), []);
  assert.deepEqual(repository.upsertTeammateRelationships(null), []);
  assert.deepEqual(repository.upsertTeammateRelationships([]), []);
  assert.equal(repository.listRelationships({ includeInactive: true }).length, 0);
});

test('repository hydration from Neo4j snapshot keeps only active query-ready relationships', async () => {
  const originalDriver = neo4j.driver;
  const originalAuthBasic = neo4j.auth.basic;
  let canonicalReadCount = 0;
  let relationshipReadCount = 0;

  const activeRelationshipId = createRelationshipId({
    playerAId: '8477934',
    playerBId: '8478402',
    supportingGameId: '2025021042',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2025-2026',
    supportingTeamId: '22'
  });
  const inactiveRelationshipId = createRelationshipId({
    playerAId: '8475786',
    playerBId: '8477000',
    supportingGameId: '2024021042',
    supportingGameType: 'regular_season',
    supportingSeasonLabel: '2024-2025',
    supportingTeamId: '11'
  });

  neo4j.auth.basic = () => ({ token: 'mock-auth' });
  neo4j.driver = () => ({
    async close() {},
    session() {
      return {
        async close() {},
        async run(query) {
          if (query.includes('CREATE CONSTRAINT canonical_player_id')) {
            return { records: [] };
          }

          if (query.includes('MATCH (player:CanonicalPlayer)')) {
            if (canonicalReadCount > 0) {
              return { records: [] };
            }
            canonicalReadCount += 1;
            return {
              records: [
                {
                  get(key) {
                    if (key === 'player') {
                      return {
                        properties: {
                          canonicalPlayerId: '8478402',
                          displayName: 'Connor McDavid',
                          lastGraphWriteAt: '2026-03-14T19:00:00.000Z',
                          lastSourceUpdateAt: '2026-03-14T19:00:00.000Z',
                          normalizedName: 'connor mcdavid',
                          sourceAttributesJson: '{}',
                          status: 'active'
                        }
                      };
                    }
                    return null;
                  }
                }
              ]
            };
          }

          if (query.includes('MATCH (playerA:CanonicalPlayer)-[relationship:TEAMMATE]->(playerB:CanonicalPlayer)')) {
            if (relationshipReadCount > 0) {
              return { records: [] };
            }
            relationshipReadCount += 1;
            return {
              records: [
                {
                  get(key) {
                    if (key === 'relationship') {
                      return {
                        properties: {
                          isInQueryReadySnapshot: true,
                          lastQueryReadyAt: '2026-03-14T19:00:00.000Z',
                          lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
                          relationshipId: activeRelationshipId,
                          relationshipStatus: TEAMMATE_RELATIONSHIP_STATUSES.ACTIVE,
                          sourceSnapshotId: 'snapshot-hydrated-active',
                          supportingGameId: '2025021042',
                          supportingGameType: 'regular_season',
                          supportingSeasonLabel: '2025-2026',
                          supportingTeamId: '22'
                        }
                      };
                    }
                    if (key === 'playerAId') {
                      return '8477934';
                    }
                    if (key === 'playerBId') {
                      return '8478402';
                    }
                    return null;
                  }
                },
                {
                  get(key) {
                    if (key === 'relationship') {
                      return {
                        properties: {
                          isInQueryReadySnapshot: true,
                          lastQueryReadyAt: null,
                          lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
                          relationshipId: inactiveRelationshipId,
                          relationshipStatus: TEAMMATE_RELATIONSHIP_STATUSES.INACTIVE,
                          sourceSnapshotId: 'snapshot-hydrated-inactive',
                          supportingGameId: '2024021042',
                          supportingGameType: 'regular_season',
                          supportingSeasonLabel: '2024-2025',
                          supportingTeamId: '11'
                        }
                      };
                    }
                    if (key === 'playerAId') {
                      return '8475786';
                    }
                    if (key === 'playerBId') {
                      return '8477000';
                    }
                    return null;
                  }
                }
              ]
            };
          }

          return { records: [] };
        }
      };
    }
  });

  const repository = createPlayerRelationshipRepository({
    config: {
      neo4jDatabase: 'neo4j',
      neo4jEnabled: true,
      neo4jFallbackEnabled: false,
      neo4jPassword: 'password',
      neo4jUri: 'neo4j://mock',
      neo4jUsername: 'neo4j'
    },
    logger: {
      error() {}
    }
  });

  try {
    await repository.waitForIdle();
    assert.equal(repository.listCanonicalPlayers().length, 1);
    assert.equal(repository.listRelationships({ includeInactive: true }).length, 2);
    assert.equal(
      repository.listRelationships({
        includeInactive: true,
        readMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
      }).length,
      1
    );
    assert.equal(
      repository.listRelationships({
        includeInactive: true,
        readMode: VALIDATION_READ_MODES.LAST_QUERY_READY_STATE
      })[0].relationshipId,
      activeRelationshipId
    );
    assert.deepEqual(repository.getSearchRevisions(), {
      canonicalPlayersRevision: 1,
      relationshipsRevision: 1
    });
  } finally {
    await repository.close();
    neo4j.driver = originalDriver;
    neo4j.auth.basic = originalAuthBasic;
  }
});

test('repository listTeamYearOptions and random-player selection cover single-player and extracted-year branches', () => {
  const repository = createPlayerRelationshipRepository();
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      lastGraphWriteAt: '2026-03-14T19:00:00.000Z',
      lastSourceUpdateAt: '2026-03-14T19:00:00.000Z',
      normalizedName: 'connor mcdavid'
    })
  );
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-team-years',
      lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
      playerAId: '8478402',
      playerBId: '8477934',
      sourceSnapshotId: 'snapshot-team-years',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );

  const options = repository.listTeamYearOptions();
  assert.deepEqual(options.teamIds, ['22']);
  assert.deepEqual(options.years, ['2025', '2026']);
  assert.equal(repository.getRandomCanonicalPlayerId(), '8478402');
});

test('repository team-season and team-year queries skip inactive rows by default and include them when requested', () => {
  const repository = createPlayerRelationshipRepository();
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-active-team-season',
      lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
      playerAId: '8478402',
      playerBId: '8477934',
      sourceSnapshotId: 'snapshot-active-team-season',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    })
  );
  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-inactive-team-season',
      lastValidatedFromSourceAt: '2026-03-14T19:00:00.000Z',
      playerAId: '8478402',
      playerBId: '8477000',
      relationshipStatus: TEAMMATE_RELATIONSHIP_STATUSES.INACTIVE,
      sourceSnapshotId: 'snapshot-inactive-team-season',
      supportingGameId: '2024021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2024-2025',
      supportingTeamId: '11'
    })
  );

  assert.deepEqual(repository.listTeamSeasonPairsForPlayer({ playerId: '   ' }), []);
  assert.deepEqual(repository.listTeamSeasonPairsForPlayer({ playerId: '8478402' }), [
    {
      seasonLabel: '2025-2026',
      teamId: '22'
    }
  ]);
  assert.deepEqual(
    repository.listTeamSeasonPairsForPlayer({
      includeInactive: true,
      playerId: '8478402'
    }),
    [
      {
        seasonLabel: '2025-2026',
        teamId: '22'
      },
      {
        seasonLabel: '2024-2025',
        teamId: '11'
      }
    ]
  );

  assert.deepEqual(repository.listTeamYearOptions(), {
    teamIds: ['22'],
    years: ['2025', '2026']
  });
  assert.deepEqual(repository.listTeamYearOptions({ includeInactive: true }), {
    teamIds: ['22', '11'],
    years: ['2025', '2026', '2024']
  });
});

test('request validator and identity resolver enforce malformed-input and duplicate-identity rules', () => {
  const validator = createGraphMaintenanceRequestValidator();
  const identityResolutionService = createCanonicalPlayerIdentityResolutionService();

  assert.throws(
    () => validator.validateBatchSubmission(null),
    /The graph-ingestion request is invalid/u
  );
  assert.throws(
    () =>
      validator.validateBatchSubmission({
        batchId: '',
        playerRecords: [],
        relationshipRecords: [],
        sourceSnapshotId: ''
      }),
    (error) => {
      assert.equal(error.fieldErrors[0].reason, 'missing_required_field');
      return true;
    }
  );
  assert.throws(
    () =>
      validator.validateBatchSubmission({
        batchId: 'batch-1',
        playerRecords: 'invalid',
        relationshipRecords: {},
        sourceSnapshotId: 'snapshot-1'
      }),
    (error) => {
      assert.equal(error.fieldErrors.some((fieldError) => fieldError.reason === 'invalid_array'), true);
      return true;
    }
  );
  assert.throws(
    () =>
      validator.validateBatchSubmission({
        batchId: 'batch-1',
        playerRecords: [{}],
        relationshipRecords: [
          {
            playerAId: '8478402',
            playerBId: '8478402',
            supportingGameId: '2025021042',
            supportingGameType: 'regular_season',
            supportingSeasonLabel: '2025-2026',
            supportingTeamId: '22'
          }
        ],
        sourceSnapshotId: 'snapshot-1'
      }),
    (error) => {
      assert.equal(
        error.fieldErrors.some((fieldError) => fieldError.reason === 'invalid_player_record'),
        true
      );
      assert.equal(
        error.fieldErrors.some((fieldError) => fieldError.reason === 'invalid_relationship_record'),
        true
      );
      return true;
    }
  );
  assert.throws(
    () =>
      validator.validateRelationshipQuery({
        playerAId: '8478402',
        playerBId: '8478402'
      }),
    /player-relationship query is invalid/u
  );
  assert.throws(
    () => validator.validateRelationshipQuery({ playerAId: '8478402' }),
    /player-relationship query is invalid/u
  );
  assert.throws(
    () => validator.validateRelationshipQuery({ playerBId: '8477934' }),
    /player-relationship query is invalid/u
  );
  assert.throws(
    () => validator.validateRetryRequest('batch-1', { retryMode: 'selected_records' }),
    /graph-retry request is invalid/u
  );
  assert.throws(
    () => validator.validateRetryRequest('', { retryMode: 'all_pending' }),
    /graph-ingestion batch identifier is invalid/u
  );
  assert.throws(
    () => validator.validateRetryRequest('batch-1', { retryMode: 'invalid' }),
    /graph-retry request is invalid/u
  );
  assert.throws(
    () =>
      validator.validateRetryRequest('batch-1', {
        failedRecordIds: ['valid', ''],
        retryMode: 'selected_records'
      }),
    /graph-retry request is invalid/u
  );
  assert.equal(validator.assertBatchId(' batch-1 '), 'batch-1');
  assert.deepEqual(
    validator.validateBatchSubmission(createValidRelationshipBatch({
      batchId: 'validator-batch'
    })).batchId,
    'validator-batch'
  );
  assert.deepEqual(
    validator.validateRelationshipQuery({
      playerAId: '8478402',
      playerBId: '8477934'
    }),
    {
      playerAId: '8478402',
      playerBId: '8477934'
    }
  );
  assert.deepEqual(
    validator.validateRetryRequest('batch-1', {
      failedRecordIds: ['failed-1'],
      retryMode: 'selected_records'
    }),
    {
      batchId: 'batch-1',
      failedRecordIds: ['failed-1'],
      retryMode: 'selected_records'
    }
  );
  assert.throws(
    () =>
      validator.validateBatchSubmission({
        batchId: 'batch-thrown-values',
        playerRecords: [
          {
            get canonicalPlayerId() {
              throw 'player boom';
            }
          }
        ],
        relationshipRecords: [
          {
            get playerAId() {
              throw 'relationship boom';
            }
          }
        ],
        sourceSnapshotId: 'snapshot-thrown-values'
      }),
    (error) => {
      assert.equal(
        error.fieldErrors.some(
          (fieldError) =>
            fieldError.reason === 'invalid_player_record' &&
            fieldError.message === 'The player record is invalid.'
        ),
        true
      );
      assert.equal(
        error.fieldErrors.some(
          (fieldError) =>
            fieldError.reason === 'invalid_relationship_record' &&
            fieldError.message === 'The relationship record is invalid.'
        ),
        true
      );
      return true;
    }
  );

  const resolution = identityResolutionService.isolateConflictedRecords({
    batchId: 'batch-1',
    occurredAt: '2026-03-14T19:00:00.000Z',
    playerRecords: [
      createNormalizedPlayerRecord({
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid'
      }),
      createNormalizedPlayerRecord({
        canonicalPlayerId: 'duplicate-8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid'
      }),
      createNormalizedPlayerRecord({
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl',
        normalizedName: 'leon draisaitl'
      })
    ],
    relationshipRecords: [
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: 'duplicate-8478402',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }),
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8477934',
        playerBId: '8475786',
        supportingGameId: '2025021034',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      })
    ]
  });

  assert.deepEqual(resolution.conflictedPlayerIds, ['8478402', 'duplicate-8478402']);
  assert.equal(resolution.failedRecords.length, 1);
  assert.equal(resolution.safePlayerRecords.length, 1);
  assert.equal(resolution.safeRelationshipRecords.length, 1);
  assert.equal(
    identityResolutionService.isolateConflictedRecords({
      batchId: 'batch-2',
      occurredAt: '2026-03-14T19:00:00.000Z',
      playerRecords: [
        createNormalizedPlayerRecord({
          canonicalPlayerId: 'same-id',
          displayName: 'Player One',
          normalizedName: 'player one'
        }),
        createNormalizedPlayerRecord({
          canonicalPlayerId: 'same-id',
          displayName: 'Player Two',
          normalizedName: 'player two'
        })
      ],
      relationshipRecords: []
    }).conflictedPlayerIds.includes('same-id'),
    true
  );
  assert.equal(
    identityResolutionService.isolateConflictedRecords({
      batchId: 'batch-3',
      occurredAt: '2026-03-14T19:00:00.000Z',
      playerRecords: [
        createNormalizedPlayerRecord({
          canonicalPlayerId: 'same-display-id',
          displayName: 'Player Three',
          normalizedName: 'player three'
        }),
        createNormalizedPlayerRecord({
          canonicalPlayerId: 'same-display-id',
          displayName: 'Player Three',
          normalizedName: 'player three alt'
        })
      ],
      relationshipRecords: []
    }).conflictedPlayerIds.includes('same-display-id'),
    true
  );
});

test('ingestion, recovery, jobs, and query services cover duplicate, missing-player, lag, and retry branches', async () => {
  const controls = {
    graphFailureModesByGameId: {
      'game-fail-1': 'write_failure'
    },
    graphLagBatchIds: {
      'batch-lag': true
    }
  };
  const services = createGraphServices(controls);
  const validBatch = createValidRelationshipBatch({
    batchId: 'batch-valid'
  });

  const accepted = services.ingestionService.submitBatch(validBatch);
  let duplicateBatchError;
  assert.throws(
    () => services.ingestionService.submitBatch(validBatch),
    (error) => {
      duplicateBatchError = error;
      assert.match(error.message, /already exists/u);
      return true;
    }
  );
  const queryReadyResult = services.queryService.queryRelationship({
    playerAId: '8478402',
    playerBId: '8477934'
  });
  const noLagStatus = services.ingestionService.resolveLag('batch-valid');

  assert.equal(accepted.processingStatus, 'processing');
  assert.equal(duplicateBatchError.status, 409);
  assert.equal(queryReadyResult.relationshipFound, true);
  assert.equal(noLagStatus.processingStatus, 'query_ready');
  assert.equal(services.ingestionService.markLagMitigating('batch-valid'), null);
  assert.equal(services.ingestionService.getValidationReadMode(), 'current_query_ready_state');

  const missingPlayerAccepted = services.ingestionService.submitBatch({
    batchId: 'batch-missing-player',
    playerRecords: [
      createNormalizedPlayerRecord({
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid'
      })
    ],
    relationshipRecords: [
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: 'missing-player-id',
        supportingGameId: '2025021042',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      })
    ],
    sourceSnapshotId: 'snapshot-missing-player'
  });
  const missingPlayerStatus = services.ingestionService.getBatchStatus('batch-missing-player');

  assert.equal(missingPlayerAccepted.acceptedForProcessing, true);
  assert.equal(missingPlayerStatus.failedRecords[0].failureReason, 'missing_canonical_player');
  assert.equal(services.observability.listEvents().some((event) => event.eventType === 'graph_batch_query_ready'), true);

  services.ingestionService.submitBatch(createFailureRelationshipBatch());
  const retryJob = createRelationshipRecoveryJob({
    graphRecoveryService: services.recoveryService
  });
  const unresolvedRetry = await retryJob.runRetry({
    batchId: 'batch-recovery',
    failedRecordIds: [],
    retryMode: 'all_pending'
  });

  assert.equal(unresolvedRetry.postRetryStatus, 'manual_intervention_required');
  assert.throws(
    () =>
      services.recoveryService.retryFailedRecords({
        batchId: 'batch-recovery',
        failedRecordIds: ['missing-record'],
        retryMode: 'selected_records'
      }),
    /No failed relationship record exists/u
  );
  delete controls.graphFailureModesByGameId['game-fail-1'];
  const selectedRetry = services.recoveryService.retryFailedRecords({
    batchId: 'batch-recovery',
    failedRecordIds: ['batch-recovery::write_failure::game-fail-1'],
    retryMode: 'selected_records'
  });
  assert.equal(selectedRetry.postRetryStatus, 'completed');
  assert.equal(
    services.queryService.queryRelationship({
      playerAId: '8475786',
      playerBId: '8476454'
    }).relationshipFound,
    true
  );

  const arrayToggleServices = createGraphServices({
    graphLagBatchIds: ['array-lag']
  });
  arrayToggleServices.ingestionService.submitBatch(
    createValidRelationshipBatch({
      batchId: 'array-lag'
    })
  );
  assert.equal(
    arrayToggleServices.ingestionService.getBatchStatus('array-lag').processingStatus,
    'degraded_indexing'
  );
  assert.equal(arrayToggleServices.ingestionService.getValidationReadMode(), 'last_query_ready_state');
  arrayToggleServices.ingestionService.resolveLag('array-lag');

  const setToggleServices = createGraphServices({
    graphLagBatchIds: new Set(['set-lag'])
  });
  setToggleServices.ingestionService.submitBatch(
    createValidRelationshipBatch({
      batchId: 'set-lag'
    })
  );
  assert.equal(
    setToggleServices.ingestionService.getBatchStatus('set-lag').processingStatus,
    'degraded_indexing'
  );
  setToggleServices.ingestionService.resolveLag('set-lag');

  const conflictServices = createGraphServices();
  conflictServices.ingestionService.submitBatch(createConflictRelationshipBatch());
  assert.equal(
    conflictServices.observability
      .listAlerts()
      .some((alert) => alert.alertType === 'graph_manual_intervention_required'),
    true
  );

  const lagWithFailuresControls = {
    graphFailureModesByGameId: {
      'game-fail-1': 'write_failure'
    },
    graphLagBatchIds: {
      'batch-recovery': true
    }
  };
  const lagWithFailuresServices = createGraphServices(lagWithFailuresControls);
  lagWithFailuresServices.ingestionService.submitBatch(createFailureRelationshipBatch());
  assert.equal(
    lagWithFailuresServices.ingestionService.resolveLag('batch-recovery').processingStatus,
    'awaiting_recovery'
  );
  const openLagServices = createGraphServices({
    graphLagBatchIds: {
      'batch-open-lag': true
    }
  });
  openLagServices.ingestionService.submitBatch(
    createValidRelationshipBatch({
      batchId: 'batch-open-lag'
    })
  );
  openLagServices.ingestionService.replaceFailedRecords({
    batchId: 'batch-open-lag',
    failedRecords: [],
    occurredAt: '2026-03-14T19:03:00.000Z'
  });
  assert.equal(
    openLagServices.ingestionService.getBatchStatus('batch-open-lag').processingStatus,
    'degraded_indexing'
  );

  const retriableControls = {
    graphFailureModesByGameId: {
      'game-fail-1': 'write_failure'
    },
    graphLagBatchIds: {
      'batch-lag': true
    }
  };
  const retriableServices = createGraphServices(retriableControls);
  retriableServices.ingestionService.submitBatch(createFailureRelationshipBatch());
  delete retriableControls.graphFailureModesByGameId['game-fail-1'];
  const recoveryJob = createRelationshipRecoveryJob({
    graphRecoveryService: retriableServices.recoveryService
  });
  const recoveryResult = await recoveryJob.runRetry({
    batchId: 'batch-recovery',
    failedRecordIds: [],
    retryMode: 'all_pending'
  });
  const lagAccepted = retriableServices.ingestionService.submitBatch(createLagRelationshipBatch());
  const indexMonitorJob = createGraphIndexMonitorJob({
    graphIngestionService: retriableServices.ingestionService
  });
  const lagStatusBefore = retriableServices.ingestionService.getBatchStatus('batch-lag');
  const lagResolution = indexMonitorJob.resolveLag('batch-lag');
  const lagStatusAfter = retriableServices.ingestionService.getBatchStatus('batch-lag');
  const missingRelationship = retriableServices.queryService.queryRelationship({
    playerAId: '8478402',
    playerBId: 'missing'
  });

  assert.equal(recoveryResult.postRetryStatus, 'completed');
  assert.equal(lagAccepted.acceptedForProcessing, true);
  assert.equal(lagStatusBefore.validationReadMode, 'last_query_ready_state');
  assert.equal(lagResolution.validationReadMode, 'current_query_ready_state');
  assert.equal(lagStatusAfter.processingStatus, 'completed');
  assert.equal(missingRelationship.relationshipFound, false);

  const setRecoveryControls = {
    graphFailureModesByGameId: new Set(['game-fail-1'])
  };
  const setRecoveryServices = createGraphServices(setRecoveryControls);
  setRecoveryServices.ingestionService.submitBatch(createFailureRelationshipBatch());
  const setRecoveryResult = setRecoveryServices.recoveryService.retryFailedRecords({
    batchId: 'batch-recovery',
    failedRecordIds: [],
    retryMode: 'all_pending'
  });
  assert.equal(setRecoveryResult.postRetryStatus, 'manual_intervention_required');

  const arrayRecoveryControls = {
    graphFailureModesByGameId: ['game-fail-1']
  };
  const arrayRecoveryServices = createGraphServices(arrayRecoveryControls);
  arrayRecoveryServices.ingestionService.submitBatch(createFailureRelationshipBatch());
  arrayRecoveryServices.recoveryService.retryFailedRecords({
    batchId: 'batch-recovery',
    failedRecordIds: [],
    retryMode: 'all_pending'
  });
  arrayRecoveryControls.graphFailureModesByGameId.length = 0;
  const manualRecoveryResult = arrayRecoveryServices.recoveryService.retryFailedRecords({
    batchId: 'batch-recovery',
    failedRecordIds: [],
    retryMode: 'all_pending'
  });
  assert.equal(manualRecoveryResult.postRetryStatus, 'completed');
  const partialRetryControls = {
    graphFailureModesByGameId: {
      'game-fail-1': 'write_failure'
    }
  };
  const partialRetryServices = createGraphServices(partialRetryControls);
  partialRetryServices.ingestionService.submitBatch({
    batchId: 'batch-partial-retry',
    playerRecords: [
      createNormalizedPlayerRecord({
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid'
      }),
      createNormalizedPlayerRecord({
        canonicalPlayerId: '8477934',
        displayName: 'Leon Draisaitl',
        normalizedName: 'leon draisaitl'
      })
    ],
    relationshipRecords: [
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: '8477934',
        supportingGameId: 'game-fail-1',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      }),
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: 'missing-player-id',
        supportingGameId: 'partial-missing-player',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      })
    ],
    sourceSnapshotId: 'snapshot-partial-retry'
  });
  delete partialRetryControls.graphFailureModesByGameId['game-fail-1'];
  const partialRetryResult = partialRetryServices.recoveryService.retryFailedRecords({
    batchId: 'batch-partial-retry',
    failedRecordIds: ['batch-partial-retry::write_failure::game-fail-1'],
    retryMode: 'selected_records'
  });
  assert.equal(partialRetryResult.postRetryStatus, 'manual_intervention_required');
  assert.equal(partialRetryResult.targetRecordCount, 1);
  assert.equal(
    partialRetryServices.ingestionService.getBatchStatus('batch-partial-retry').failedRecords[0]
      .failedRecordId,
    'batch-partial-retry::missing_player::partial-missing-player'
  );

  const noToggleRecoveryServices = createGraphServices();
  noToggleRecoveryServices.ingestionService.submitBatch({
    batchId: 'missing-player-recovery',
    playerRecords: [
      createNormalizedPlayerRecord({
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid'
      })
    ],
    relationshipRecords: [
      createNormalizedRelationshipEvidenceRecord({
        playerAId: '8478402',
        playerBId: 'missing-player-id',
        supportingGameId: 'recover-missing-player',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      })
    ],
    sourceSnapshotId: 'snapshot-missing-player'
  });
  assert.equal(
    noToggleRecoveryServices.recoveryService.retryFailedRecords({
      batchId: 'missing-player-recovery',
      failedRecordIds: [],
      retryMode: 'all_pending'
    }).postRetryStatus,
    'completed'
  );
});

test('graph routes reject unauthorized callers and surface request-validation errors', async () => {
  const { app } = createTestApp();
  const server = await startTestServer(app);

  try {
    const forbiddenBatch = await postGraphIngestionBatch(server.baseUrl, createValidRelationshipBatch());
    const invalidBatch = await postGraphIngestionBatch(
      server.baseUrl,
      {
        batchId: '',
        playerRecords: [],
        relationshipRecords: [],
        sourceSnapshotId: ''
      },
      adminHeaders()
    );
    const forbiddenQuery = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8478402',
        playerBId: '8477934'
      }
    );
    const invalidQuery = await getValidationPlayerRelationship(
      server.baseUrl,
      {
        playerAId: '8478402',
        playerBId: '8478402'
      },
      backendServiceHeaders()
    );
    const validBatch = createValidRelationshipBatch({
      batchId: 'route-batch'
    });
    await postGraphIngestionBatch(server.baseUrl, validBatch, adminHeaders());
    const unknownBatch = await getGraphIngestionBatchStatus(
      server.baseUrl,
      'missing-batch',
      adminHeaders()
    );
    const invalidRetry = await postGraphRetryFailures(
      server.baseUrl,
      'route-batch',
      {
        retryMode: 'selected_records'
      },
      adminHeaders()
    );

    assert.equal(forbiddenBatch.status, 403);
    assert.equal(invalidBatch.status, 400);
    assert.equal(forbiddenQuery.status, 403);
    assert.equal(invalidQuery.status, 400);
    assert.equal(unknownBatch.status, 404);
    assert.equal(invalidRetry.status, 400);
  } finally {
    await server.close();
  }
});

test('player relationship repository covers fallback storage-key normalization and random-id fallback branches', () => {
  const repository = createPlayerRelationshipRepository();

  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '100',
      displayName: 'Player 100',
      lastGraphWriteAt: '2026-04-01T12:00:00.000Z',
      lastSourceUpdateAt: '2026-04-01T12:00:00.000Z',
      normalizedName: 'player 100'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '200',
      displayName: 'Player 200',
      lastGraphWriteAt: '2026-04-01T12:00:00.000Z',
      lastSourceUpdateAt: '2026-04-01T12:00:00.000Z',
      normalizedName: 'player 200'
    })
  );

  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-fallback-seasons',
      lastValidatedFromSourceAt: '2026-04-01T12:00:00.000Z',
      playerAId: '100',
      playerBId: '200',
      sourceSnapshotId: 'snapshot-fallback-seasons',
      supportingGameId: 'game-fallback-seasons',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: 'playoff-round',
      supportingTeamId: '22'
    })
  );

  const teamYearOptions = repository.listTeamYearOptions();
  assert.deepEqual(teamYearOptions.years, []);

  const originalMathRandom = Math.random;
  try {
    Math.random = () => 0.75;
    assert.equal(
      repository.getRandomCanonicalPlayerId(),
      '200'
    );
  } finally {
    Math.random = originalMathRandom;
  }

  assert.equal(
    repository.getRandomCanonicalPlayerId({
      randomIntImplementation: () => -1
    }),
    '100'
  );
});

test('player relationship repository explicitly covers nullish season-year extraction and random-index fallbacks', () => {
  const repository = createPlayerRelationshipRepository();

  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '10',
      displayName: 'Player 10',
      lastGraphWriteAt: '2026-04-01T12:00:00.000Z',
      lastSourceUpdateAt: '2026-04-01T12:00:00.000Z',
      normalizedName: 'player 10'
    })
  );
  repository.upsertCanonicalPlayer(
    createCanonicalPlayerRecord({
      canonicalPlayerId: '20',
      displayName: 'Player 20',
      lastGraphWriteAt: '2026-04-01T12:00:00.000Z',
      lastSourceUpdateAt: '2026-04-01T12:00:00.000Z',
      normalizedName: 'player 20'
    })
  );

  repository.upsertTeammateRelationship(
    createTeammateRelationshipRecord({
      batchId: 'batch-nullish-season-years',
      lastValidatedFromSourceAt: '2026-04-01T12:00:00.000Z',
      playerAId: '10',
      playerBId: '20',
      sourceSnapshotId: 'snapshot-nullish-season-years',
      supportingGameId: 'game-nullish-season-years',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: 'playoff-round',
      supportingTeamId: '22'
    })
  );

  assert.deepEqual(repository.listTeamYearOptions(), {
    teamIds: ['22'],
    years: []
  });

  const originalMathRandom = Math.random;
  try {
    Math.random = () => 0.75;
    assert.equal(
      repository.getRandomCanonicalPlayerId({
        randomIntImplementation: 'not-a-function'
      }),
      '20'
    );
  } finally {
    Math.random = originalMathRandom;
  }

  assert.equal(
    repository.getRandomCanonicalPlayerId({
      randomIntImplementation: () => Number.NaN
    }),
    '10'
  );
});
