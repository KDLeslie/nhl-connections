/* Purpose: Close remaining backend coverage gaps with focused branch tests from the latest coverage log. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createPublicLobbyParticipant,
  createPublicLobbyRecord
} from '../../src/models/publicLobby.js';
import { ROLES } from '../../src/security/roles.js';
import { createCandidateDatasetService } from '../../src/services/datasetRefresh/candidateDatasetService.js';
import { createDatasetPublicationService } from '../../src/services/datasetRefresh/datasetPublicationService.js';
import { createDatasetVersionRepository } from '../../src/services/datasetRefresh/datasetVersionRepository.js';
import { createSourceNormalizationService } from '../../src/services/datasetRefresh/sourceNormalizationService.js';
import { createJoinAttemptService } from '../../src/services/joinAttemptService.js';
import { createLobbyRepository } from '../../src/services/lobbyRepository.js';
import { createMatchmakingService } from '../../src/services/matchmakingService.js';
import { createPrivateLobbyStartService } from '../../src/services/privateLobbyStartService.js';
import { createPublicLobbyEventsPublisher } from '../../src/services/realtime/publicLobbyEvents.js';
import { createSourceRecord } from '../helpers/dataset-refresh-fixtures.js';
import { createFakeClock } from '../helpers/test-app.js';

function createPreferences(maxPlayers = 2) {
  return {
    region: 'ca-central',
    settings: {
      maxPlayers,
      ruleVariants: ['captains_pick'],
      timerRules: 'standard'
    }
  };
}

test('source normalization resolves fallback player name fields when display-name aliases are absent', () => {
  const sourceNormalizationService = createSourceNormalizationService();

  const normalized = sourceNormalizationService.normalizeRecords([
    {
      ...createSourceRecord(),
      playerADisplayName: '   ',
      playerAName: '  Connor McDavid  ',
      playerBDisplayName: '',
      playerBName: '  Leon Draisaitl  '
    }
  ]);

  assert.equal(normalized[0].playerADisplayName, 'Connor McDavid');
  assert.equal(normalized[0].playerBDisplayName, 'Leon Draisaitl');
});

test('candidate dataset service merges display names by quality and emits a sorted context snapshot', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });

  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-candidate-gap-base',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-gap-base',
    relationshipSnapshot: [
      {
        ...createSourceRecord({
          playerAId: '100',
          playerBId: '200',
          supportingGameId: '2025000001',
          supportingTeamId: '1'
        }),
        playerADisplayName: '100'
      },
      {
        ...createSourceRecord({
          playerAId: '300',
          playerBId: '400',
          supportingGameId: '2025000002',
          supportingGameType: 'playoff',
          supportingTeamId: '2'
        }),
        playerADisplayName: 'Legacy Name'
      },
      createSourceRecord({
        playerAId: '500',
        playerBId: '600',
        supportingGameId: '2025000003',
        supportingTeamId: '3'
      })
    ],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });

  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository
  });

  const candidate = candidateDatasetService.createCandidateDataset({
    normalizedRecords: [
      {
        ...createSourceRecord({
          playerAId: '100',
          playerBId: '200',
          supportingGameId: '2025000101',
          supportingTeamId: '1'
        }),
        playerADisplayName: 'Skater A',
        playerBDisplayName: '  Skater B  '
      },
      {
        ...createSourceRecord({
          playerAId: '300',
          playerBId: '400',
          supportingGameId: '2025000102',
          supportingGameType: 'playoff',
          supportingTeamId: '2'
        }),
        playerADisplayName: '300'
      },
      createSourceRecord({
        playerAId: '500',
        playerBId: '600',
        supportingGameId: '2025000103',
        supportingTeamId: '3'
      }),
      {
        ...createSourceRecord({
          playerAId: '050',
          playerBId: '060',
          supportingGameId: '2025000104',
          supportingTeamId: '0'
        }),
        playerADisplayName: 'Rookie Pair'
      },
      {
        ...createSourceRecord({
          playerAId: '700',
          playerBId: '800',
          supportingGameId: '2025000105',
          supportingTeamId: '4'
        }),
        playerADisplayName: '   ',
        playerBDisplayName: '\t'
      }
    ],
    refreshRunId: 'refresh-candidate-gap',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z'
  });

  assert.equal(candidate.integrityStatus, 'passed');

  const relationshipIds = candidate.relationshipSnapshot.map((record) => record.relationshipId);
  assert.deepEqual(relationshipIds, [...relationshipIds].sort());

  const upgradedRecord = candidate.relationshipSnapshot.find(
    (record) => record.relationshipId === '100::200::1::2025-2026::regular_season'
  );
  assert.equal(upgradedRecord.playerADisplayName, 'Skater A');
  assert.equal(upgradedRecord.playerBDisplayName, 'Skater B');

  const preferredExistingRecord = candidate.relationshipSnapshot.find(
    (record) => record.relationshipId === '300::400::2::2025-2026::playoff'
  );
  assert.equal(preferredExistingRecord.playerADisplayName, 'Legacy Name');

  const unnamedRecord = candidate.relationshipSnapshot.find(
    (record) => record.relationshipId === '500::600::3::2025-2026::regular_season'
  );
  assert.equal('playerADisplayName' in unnamedRecord, false);
  assert.equal('playerBDisplayName' in unnamedRecord, false);

  const blankDisplayNameRecord = candidate.relationshipSnapshot.find(
    (record) => record.relationshipId === '700::800::4::2025-2026::regular_season'
  );
  assert.equal('playerADisplayName' in blankDisplayNameRecord, false);
  assert.equal('playerBDisplayName' in blankDisplayNameRecord, false);
});

test('candidate dataset service replaces initial-style names when full names are available', () => {
  const clock = createFakeClock('2026-03-15T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });

  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-candidate-initial-upgrade',
    publishedAt: '2026-03-15T00:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-candidate-initial-upgrade',
    relationshipSnapshot: [
      {
        ...createSourceRecord({
          playerAId: '8478402',
          playerBId: '8477934',
          supportingGameId: '2025000999'
        }),
        playerADisplayName: 'C. McDavid'
      }
    ],
    sourceCutoffAt: '2026-03-15T00:00:00.000Z',
    stalenessDeadlineAt: '2026-03-16T00:00:00.000Z'
  });

  const candidateDatasetService = createCandidateDatasetService({
    clock,
    datasetVersionRepository
  });

  const candidate = candidateDatasetService.createCandidateDataset({
    normalizedRecords: [
      {
        ...createSourceRecord({
          playerAId: '8478402',
          playerBId: '8477934',
          supportingGameId: '2025001000'
        }),
        playerADisplayName: 'Connor McDavid'
      }
    ],
    refreshRunId: 'refresh-candidate-initial-upgrade',
    sourceWindowEndAt: '2026-03-15T12:00:00.000Z',
    sourceWindowStartAt: '2026-03-15T00:00:00.000Z'
  });

  const candidateNamesByPlayerId = new Map([
    [candidate.relationshipSnapshot[0].playerAId, candidate.relationshipSnapshot[0].playerADisplayName],
    [candidate.relationshipSnapshot[0].playerBId, candidate.relationshipSnapshot[0].playerBDisplayName]
  ]);
  assert.equal(candidateNamesByPlayerId.get('8478402'), 'Connor McDavid');
});

test('join attempt service falls back to the first relationship candidate when random starter selection is invalid', () => {
  const clock = createFakeClock('2026-03-15T19:15:00.000Z');
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-INVALID-RANDOM',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-existing',
          playerId: 'account:existing-account',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService: createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository
    }),
    playerRelationshipRepository: {
      listRelationships() {
        return [
          {
            playerAId: 'starter-alpha',
            playerBId: 'starter-beta'
          }
        ];
      }
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher(),
    randomIntImplementation() {
      return -1;
    }
  });

  const result = joinAttemptService.joinPublicLobby({
    player: {
      accountId: 'joiner-account',
      displayName: 'Joiner',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });

  assert.equal(result.result, 'assigned');
  assert.equal(createdMatchPayload.currentPlayerId, 'starter-alpha');
  assert.equal(createdMatchPayload.matchMode, 'non_ranked');
  assert.equal(createdMatchPayload.privacyRestricted, false);
});

test('join attempt service falls back to the first relationship candidate when no random implementation is provided', () => {
  const clock = createFakeClock('2026-03-15T19:20:00.000Z');
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby(
    createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-NO-RANDOM',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-existing',
          playerId: 'account:existing-account',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      }
    })
  );

  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock: {
      now: () => clock.now()
    },
    lobbyRepository,
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    matchmakingService: createMatchmakingService({
      clock: {
        now: () => clock.now()
      },
      lobbyRepository
    }),
    playerRelationshipRepository: {
      listRelationships() {
        return [
          {
            playerAId: 'starter-first',
            playerBId: 'starter-second'
          },
          {
            playerAId: 'starter-third',
            playerBId: 'starter-fourth'
          }
        ];
      }
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher(),
    randomIntImplementation: null
  });

  const result = joinAttemptService.joinPublicLobby({
    player: {
      accountId: 'joiner-account',
      displayName: 'Joiner',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });

  assert.equal(result.result, 'assigned');
  assert.equal(createdMatchPayload.currentPlayerId, 'starter-first');
});

test('private lobby start service falls back to the first relationship candidate when random starter selection is invalid', () => {
  const lobby = {
    connectedAt: '2026-03-16T00:00:00.000Z',
    hostAccountId: 'host-account',
    hostParticipantId: 'participant-host',
    lobbyId: 'PRIVATE-INVALID-RANDOM',
    matchStartedAt: null,
    participants: [
      {
        accountId: 'host-account',
        participantId: 'participant-host'
      },
      {
        participantId: 'participant-guest',
        playerId: 'guest:guest-1'
      }
    ],
    status: 'active',
    visibility: 'private'
  };

  let createdMatchPayload = null;
  const privateLobbyStartService = createPrivateLobbyStartService({
    clock: {
      now: () => new Date('2026-03-16T00:00:00.000Z')
    },
    errorCatalog: {
      create(errorCode) {
        const error = new Error(errorCode);
        error.errorCode = errorCode;
        return error;
      }
    },
    lobbyConnectionService: {
      assertLobbyIsRecoverable() {}
    },
    lobbyEventsPublisher: {
      publish() {}
    },
    lobbyRepository: {
      getLobby(lobbyId) {
        if (lobbyId !== lobby.lobbyId) {
          return null;
        }
        return structuredClone(lobby);
      },
      updateLobby(lobbyId, updater) {
        if (lobbyId !== lobby.lobbyId) {
          return null;
        }
        const updated = updater(structuredClone(lobby));
        Object.assign(lobby, updated);
        return structuredClone(lobby);
      }
    },
    matchRuntimeService: {
      createMatch(input) {
        createdMatchPayload = input;
        return {
          ...input,
          status: 'active'
        };
      },
      getMatch() {
        return null;
      }
    },
    playerRelationshipRepository: {
      listRelationships() {
        return [
          {
            playerAId: 'starter-alpha',
            playerBId: 'starter-beta'
          }
        ];
      }
    },
    randomIntImplementation() {
      return Number.POSITIVE_INFINITY;
    }
  });

  privateLobbyStartService.startMatch({
    lobbyId: 'PRIVATE-INVALID-RANDOM',
    sessionAccountId: 'host-account'
  });

  assert.equal(createdMatchPayload.currentPlayerId, 'starter-alpha');
});

test('join attempt service preserves ranked mode when a ranked public lobby starts', () => {
  const clock = createFakeClock('2026-03-16T00:00:00.000Z');
  const lobbyRepository = createLobbyRepository();
  lobbyRepository.seedLobby({
    ...createPublicLobbyRecord({
      createdAt: clock.now().toISOString(),
      lobbyId: 'PUBLIC-RANKED-RUNTIME',
      participants: [
        createPublicLobbyParticipant({
          displayName: 'Ranked Existing',
          joinedAt: clock.now().toISOString(),
          participantId: 'participant-ranked-existing',
          playerId: 'account:ranked-existing',
          ready: true
        })
      ],
      region: 'ca-central',
      settings: {
        maxPlayers: 2,
        ruleVariants: ['captains_pick'],
        timerRules: 'standard'
      },
      status: 'open',
      updatedAt: clock.now().toISOString()
    }),
    matchMode: 'ranked'
  });
  const matchmakingService = createMatchmakingService({
    lobbyRepository
  });
  let createdMatchPayload = null;
  const joinAttemptService = createJoinAttemptService({
    clock,
    lobbyRepository,
    matchmakingService,
    matchRuntimeService: {
      getMatch() {
        return null;
      },
      createMatch(payload) {
        createdMatchPayload = structuredClone(payload);
        return payload;
      }
    },
    publicLobbyEventsPublisher: createPublicLobbyEventsPublisher(),
    playerRelationshipRepository: {
      listRelationships() {
        return [];
      }
    }
  });

  const result = joinAttemptService.joinPublicLobby({
    player: {
      accountId: 'ranked-joiner',
      displayName: 'Ranked Joiner',
      role: ROLES.REGISTERED_USER
    },
    preferences: createPreferences(2)
  });

  assert.equal(result.result, 'assigned');
  joinAttemptService.synchronizePublicLobbyLifecycle({
    lobbyId: 'PUBLIC-RANKED-RUNTIME'
  });
  assert.equal(createdMatchPayload.matchId, 'PUBLIC-RANKED-RUNTIME');
  assert.equal(createdMatchPayload.matchMode, 'ranked');
  assert.equal(lobbyRepository.getLobby('PUBLIC-RANKED-RUNTIME')?.matchMode, 'ranked');
});

test('dataset publication service exposes active/fallback accessors and rejects failed candidates', async () => {
  let resolveOpenAlertsCalls = 0;
  let publishInput = null;
  const datasetVersionRepository = {
    getCurrentDatasetOrThrow() {
      return {
        datasetVersionId: 'dataset-active'
      };
    },
    markCurrentDatasetAsLastKnownGood() {
      return {
        datasetVersionId: 'dataset-active',
        publicationStatus: 'last_known_good'
      };
    },
    publishCandidate(input) {
      publishInput = input;
      return {
        datasetVersionId: input.datasetVersionId,
        publishedAt: input.publishedAt,
        relationshipSnapshot: []
      };
    }
  };
  const datasetPublicationService = createDatasetPublicationService({
    clock: {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    },
    datasetVersionRepository,
    refreshFailureAlertService: {
      resolveOpenAlerts() {
        resolveOpenAlertsCalls += 1;
      }
    }
  });

  assert.equal(
    datasetPublicationService.getActiveDataset().datasetVersionId,
    'dataset-active'
  );
  assert.equal(
    datasetPublicationService.markFallbackDatasetActive().publicationStatus,
    'last_known_good'
  );

  const published = await datasetPublicationService.publishCandidate({
    candidateVersion: {
      candidateVersionId: 'candidate-ok',
      integrityStatus: 'passed'
    },
    refreshRunId: 'refresh-ok',
    sourceCutoffAt: '2026-03-15T11:59:00.000Z'
  });
  assert.equal(published.datasetVersionId, 'dataset-refresh-ok');
  assert.equal(publishInput.candidateVersionId, 'candidate-ok');
  assert.equal(resolveOpenAlertsCalls, 1);

  await assert.rejects(
    () =>
      datasetPublicationService.publishCandidate({
        candidateVersion: {
          candidateVersionId: 'candidate-failed',
          integrityStatus: 'failed'
        },
        refreshRunId: 'refresh-failed',
        sourceCutoffAt: '2026-03-15T11:59:00.000Z'
      }),
    (error) => error.code === 'candidate_integrity_failed'
  );
});

test('dataset publication service updates canonical players, preserves better names, and replaces active relationships', async () => {
  const upsertedPlayers = [];
  const replacedRelationshipPayloads = [];
  let waitForIdleCalls = 0;
  let resolveOpenAlertsCalls = 0;

  const datasetPublicationService = createDatasetPublicationService({
    clock: {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    },
    datasetVersionRepository: {
      publishCandidate(input) {
        return {
          datasetVersionId: input.datasetVersionId,
          publishedAt: input.publishedAt,
          relationshipSnapshot: [
            {
              playerAId: '8478402',
              playerADisplayName: '8478402',
              playerBId: '8477934',
              playerBDisplayName: ' Leon Draisaitl ',
              relationshipId: '8477934::8478402::22::2025-2026::regular_season',
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            },
            {
              playerAId: '8478402',
              playerADisplayName: 'Connor McDavid',
              playerBId: '8479344',
              playerBDisplayName: '8479344',
              relationshipId: '8478402::8479344::22::2025-2026::regular_season',
              supportingGameId: '2025021043',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            },
            {
              playerAId: '9000001',
              playerBId: '9000002',
              relationshipId: '9000001::9000002::22::2025-2026::regular_season',
              supportingGameId: '2025021044',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            },
            {
              playerAId: '8478402',
              playerADisplayName: 'Ivan Barbashev',
              playerBId: '8477934',
              playerBDisplayName: 'Leon Draisaitl',
              relationshipId: '8477934::8478402::31::2025-2026::regular_season',
              supportingGameId: '2025021044-alt',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '31'
            },
            {
              playerAId: '8475343',
              playerADisplayName: 'Nic Dowd',
              playerBId: '8477934',
              playerBDisplayName: 'Leon Draisaitl',
              relationshipId: '8475343::8477934::22::2025-2026::regular_season',
              supportingGameId: '2025021046',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            },
            {
              playerAId: '9300001',
              playerADisplayName: '   ',
              playerBId: '9300002',
              playerBDisplayName: '  ',
              relationshipId: '9300001::9300002::22::2025-2026::regular_season',
              supportingGameId: '2025021045',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        if (canonicalPlayerId === '8478402') {
          return {
            displayName: 'C. McDavid',
            sourceAttributes: {
              source: 'existing'
            },
            status: 'merged'
          };
        }

        if (canonicalPlayerId === '8479344') {
          return {
            displayName: 'Depth Forward',
            sourceAttributes: {
              source: 'existing-depth'
            },
            status: 'retired_from_source'
          };
        }

        if (canonicalPlayerId === '8475343') {
          return {
            displayName: 'Ivan Barbashev',
            sourceAttributes: {
              source: 'stale-conflict'
            },
            status: 'active'
          };
        }

        return null;
      },
      replaceActiveRelationships(payload) {
        replacedRelationshipPayloads.push(payload);
      },
      upsertCanonicalPlayer(record) {
        upsertedPlayers.push(record);
      },
      async waitForIdle() {
        waitForIdleCalls += 1;
      }
    },
    refreshFailureAlertService: {
      resolveOpenAlerts() {
        resolveOpenAlertsCalls += 1;
      }
    }
  });

  const published = await datasetPublicationService.publishCandidate({
    candidateVersion: {
      candidateVersionId: 'candidate-publish',
      integrityStatus: 'passed'
    },
    refreshRunId: 'refresh-publish',
    sourceCutoffAt: '2026-03-15T11:59:00.000Z'
  });

  assert.equal(published.datasetVersionId, 'dataset-refresh-publish');
  assert.equal(waitForIdleCalls, 1);
  assert.equal(resolveOpenAlertsCalls, 1);
  assert.equal(upsertedPlayers.length, 3);

  const player8477934 = upsertedPlayers.find((player) => player.canonicalPlayerId === '8477934');
  assert.equal(player8477934.displayName, 'Leon Draisaitl');

  const player8478402 = upsertedPlayers.find((player) => player.canonicalPlayerId === '8478402');
  assert.equal(player8478402.displayName, 'Connor McDavid');
  assert.deepEqual(player8478402.sourceAttributes, {
    source: 'existing'
  });
  assert.equal(player8478402.status, 'merged');

  const player8479344 = upsertedPlayers.find((player) => player.canonicalPlayerId === '8479344');
  assert.equal(player8479344, undefined);

  const player8475343 = upsertedPlayers.find((player) => player.canonicalPlayerId === '8475343');
  assert.equal(player8475343.displayName, 'Nic Dowd');
  assert.deepEqual(player8475343.sourceAttributes, {
    source: 'stale-conflict'
  });
  assert.equal(player8475343.status, 'active');

  assert.equal(replacedRelationshipPayloads.length, 1);
  assert.equal(replacedRelationshipPayloads[0].relationshipRecords.length, 6);
  assert.equal(
    replacedRelationshipPayloads[0].relationshipRecords[0].sourceSnapshotId,
    'dataset-refresh-publish'
  );
});

test('dataset publication service appends scheduled relationships without replacing existing ones', async () => {
  const upsertedPlayers = [];
  const upsertedRelationships = [];
  const committedSnapshots = [];
  let waitForIdleCalls = 0;

  const datasetPublicationService = createDatasetPublicationService({
    clock: {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    },
    datasetVersionRepository: {
      publishCandidate(input) {
        return {
          datasetVersionId: input.datasetVersionId,
          publishedAt: input.publishedAt,
          relationshipSnapshot: [
            {
              playerAId: '8478402',
              playerADisplayName: 'Connor McDavid',
              playerBId: '8477934',
              playerBDisplayName: 'Leon Draisaitl',
              relationshipId: '8477934::8478402::22::2025-2026::regular_season',
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        return null;
      },
      replaceActiveRelationships() {
        throw new Error('replace should not be used for scheduled publishes');
      },
      commitQueryReadySnapshot({ occurredAt }) {
        committedSnapshots.push(occurredAt);
      },
      upsertCanonicalPlayer(record) {
        upsertedPlayers.push(record);
      },
      upsertTeammateRelationship(record) {
        upsertedRelationships.push(record);
      },
      async waitForIdle() {
        waitForIdleCalls += 1;
      }
    },
    refreshFailureAlertService: {
      resolveOpenAlerts() {}
    }
  });

  const published = await datasetPublicationService.publishCandidate({
    candidateVersion: {
      candidateVersionId: 'candidate-scheduled-append',
      integrityStatus: 'passed'
    },
    refreshRunId: 'refresh-scheduled-append',
    refreshRunTriggerType: 'scheduled_daily',
    sourceCutoffAt: '2026-03-15T11:59:00.000Z'
  });

  assert.equal(published.datasetVersionId, 'dataset-refresh-scheduled-append');
  assert.equal(upsertedPlayers.length, 2);
  assert.equal(upsertedRelationships.length, 1);
  assert.equal(upsertedRelationships[0].sourceSnapshotId, 'dataset-refresh-scheduled-append');
  assert.equal(committedSnapshots.length, 1);
  assert.equal(waitForIdleCalls, 1);
});

test('dataset publication service ignores blank canonical ids in relationship snapshots before downstream failures', async () => {
  const datasetPublicationService = createDatasetPublicationService({
    clock: {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    },
    datasetVersionRepository: {
      publishCandidate(input) {
        return {
          datasetVersionId: input.datasetVersionId,
          publishedAt: input.publishedAt,
          relationshipSnapshot: [
            {
              playerAId: undefined,
              playerBId: '8477934',
              playerBDisplayName: '8477934',
              relationshipId: '::8477934::22::2025-2026::regular_season',
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer() {
        throw new Error('stop-before-replace');
      },
      replaceActiveRelationships() {
        throw new Error('replace should not be reached');
      },
      upsertCanonicalPlayer() {},
      async waitForIdle() {}
    },
    refreshFailureAlertService: {
      resolveOpenAlerts() {}
    }
  });

  await assert.rejects(
    () =>
      datasetPublicationService.publishCandidate({
        candidateVersion: {
          candidateVersionId: 'candidate-blank-player-id',
          integrityStatus: 'passed'
        },
        refreshRunId: 'refresh-blank-player-id',
        sourceCutoffAt: '2026-03-15T11:59:00.000Z'
      }),
    /stop-before-replace/
  );
});

test('dataset publication service uses candidate changed-player hints to avoid full snapshot player scans', async () => {
  const scannedPlayerIds = [];
  let capturedCandidateSnapshot = null;

  const datasetPublicationService = createDatasetPublicationService({
    clock: {
      now: () => new Date('2026-03-15T12:00:00.000Z')
    },
    datasetVersionRepository: {
      publishCandidate(input) {
        capturedCandidateSnapshot = input.candidateRelationshipSnapshot;
        return {
          datasetVersionId: input.datasetVersionId,
          publishedAt: input.publishedAt,
          relationshipSnapshot: [
            {
              playerAId: '8478402',
              playerADisplayName: 'Connor McDavid',
              playerBId: '8477934',
              playerBDisplayName: 'Leon Draisaitl',
              relationshipId: '8477934::8478402::22::2025-2026::regular_season',
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(canonicalPlayerId) {
        scannedPlayerIds.push(canonicalPlayerId);
        return null;
      },
      replaceActiveRelationships() {},
      upsertCanonicalPlayer() {},
      async waitForIdle() {}
    },
    refreshFailureAlertService: {
      resolveOpenAlerts() {}
    }
  });

  const candidateRelationshipSnapshot = [
    {
      playerAId: '8478402',
      playerADisplayName: 'Connor McDavid',
      playerBId: '8477934',
      playerBDisplayName: 'Leon Draisaitl',
      relationshipId: '8477934::8478402::22::2025-2026::regular_season',
      supportingGameId: '2025021042',
      supportingGameType: 'regular_season',
      supportingSeasonLabel: '2025-2026',
      supportingTeamId: '22'
    }
  ];

  await datasetPublicationService.publishCandidate({
    candidateVersion: {
      candidateVersionId: 'candidate-optimized-player-scan',
      changedCanonicalPlayers: [
        {
          canonicalPlayerId: '8478402',
          displayName: 'Connor McDavid'
        }
      ],
      integrityStatus: 'passed',
      relationshipSnapshot: candidateRelationshipSnapshot
    },
    refreshRunId: 'refresh-optimized-player-scan',
    sourceCutoffAt: '2026-03-15T11:59:00.000Z'
  });

  assert.equal(capturedCandidateSnapshot, candidateRelationshipSnapshot);
  assert.deepEqual(scannedPlayerIds, ['8478402']);
});
