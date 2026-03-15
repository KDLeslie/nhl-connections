/* Purpose: Provide stable UC-37 player-graph fixtures aligned with NHL API player and game payload shapes. */

function createPlayerRecord({
  canonicalPlayerId,
  currentTeamAbbrev = 'EDM',
  currentTeamId = '22',
  displayName,
  normalizedName,
  position = 'C',
  sourceAttributes = {}
}) {
  return {
    canonicalPlayerId,
    displayName,
    normalizedName,
    sourceAttributes: {
      currentTeamAbbrev,
      currentTeamId,
      isActive: true,
      position,
      ...sourceAttributes
    }
  };
}

function createRelationshipRecord({
  playerAId,
  playerBId,
  supportingGameId,
  supportingGameType = 'regular_season',
  supportingSeasonLabel = '2025-2026',
  supportingTeamId = '22',
  sourceAttributes = {}
}) {
  return {
    playerAId,
    playerBId,
    supportingGameId,
    supportingGameType,
    supportingSeasonLabel,
    supportingTeamId,
    sourceAttributes: {
      gameDate: '2026-03-13',
      originalApiGameTypeId: supportingGameType === 'playoff' ? 3 : 2,
      teamAbbrev: 'EDM',
      ...sourceAttributes
    }
  };
}

export function createEdmontonPlayerRecords() {
  return [
    createPlayerRecord({
      canonicalPlayerId: '8478402',
      displayName: 'Connor McDavid',
      normalizedName: 'connor mcdavid'
    }),
    createPlayerRecord({
      canonicalPlayerId: '8477934',
      displayName: 'Leon Draisaitl',
      normalizedName: 'leon draisaitl',
      position: 'L'
    }),
    createPlayerRecord({
      canonicalPlayerId: '8475786',
      displayName: 'Zach Hyman',
      normalizedName: 'zach hyman',
      position: 'L'
    }),
    createPlayerRecord({
      canonicalPlayerId: '8476454',
      displayName: 'Ryan Nugent-Hopkins',
      normalizedName: 'ryan nugent hopkins',
      position: 'C'
    }),
    createPlayerRecord({
      canonicalPlayerId: '8483512',
      displayName: 'Matt Savoie',
      normalizedName: 'matt savoie',
      position: 'C'
    })
  ];
}

export function createValidRelationshipBatch(overrides = {}) {
  return {
    batchId: overrides.batchId ?? 'batch-query-ready',
    playerRecords: overrides.playerRecords ?? createEdmontonPlayerRecords().slice(0, 3),
    relationshipRecords: overrides.relationshipRecords ?? [
      createRelationshipRecord({
        playerAId: '8478402',
        playerBId: '8477934',
        supportingGameId: '2025021042'
      })
    ],
    sourceSnapshotId: overrides.sourceSnapshotId ?? 'snapshot-query-ready'
  };
}

export function createConflictRelationshipBatch() {
  return {
    batchId: 'batch-conflict',
    playerRecords: [
      createPlayerRecord({
        canonicalPlayerId: '8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid'
      }),
      createPlayerRecord({
        canonicalPlayerId: 'duplicate-8478402',
        displayName: 'Connor McDavid',
        normalizedName: 'connor mcdavid',
        sourceAttributes: {
          currentTeamId: '999',
          upstreamConflictMarker: true
        }
      }),
      createPlayerRecord({
        canonicalPlayerId: '8475786',
        displayName: 'Zach Hyman',
        normalizedName: 'zach hyman',
        position: 'L'
      }),
      createPlayerRecord({
        canonicalPlayerId: '8476454',
        displayName: 'Ryan Nugent-Hopkins',
        normalizedName: 'ryan nugent hopkins'
      })
    ],
    relationshipRecords: [
      createRelationshipRecord({
        playerAId: '8478402',
        playerBId: 'duplicate-8478402',
        supportingGameId: '2025021034'
      }),
      createRelationshipRecord({
        playerAId: '8475786',
        playerBId: '8476454',
        supportingGameId: '2025021023'
      })
    ],
    sourceSnapshotId: 'snapshot-conflict'
  };
}

export function createFailureRelationshipBatch() {
  return {
    batchId: 'batch-recovery',
    playerRecords: createEdmontonPlayerRecords().slice(0, 4),
    relationshipRecords: [
      createRelationshipRecord({
        playerAId: '8478402',
        playerBId: '8477934',
        supportingGameId: '2025021007'
      }),
      createRelationshipRecord({
        playerAId: '8475786',
        playerBId: '8476454',
        supportingGameId: 'game-fail-1'
      })
    ],
    sourceSnapshotId: 'snapshot-recovery'
  };
}

export function createLagRelationshipBatch() {
  return {
    batchId: 'batch-lag',
    playerRecords: createEdmontonPlayerRecords().slice(2),
    relationshipRecords: [
      createRelationshipRecord({
        playerAId: '8475786',
        playerBId: '8483512',
        supportingGameId: '2025020986'
      })
    ],
    sourceSnapshotId: 'snapshot-lag'
  };
}

export function adminHeaders() {
  return {
    'x-player-role': 'admin'
  };
}

export function backendServiceHeaders() {
  return {
    'x-player-role': 'backend_service'
  };
}
