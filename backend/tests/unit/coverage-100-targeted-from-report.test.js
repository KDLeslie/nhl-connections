/* Purpose: Add targeted unit coverage for the exact service gaps listed in test-coverage.txt. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createSqliteConnection } from '../../src/db/sqlite.js';
import { createChainSnapshotService } from '../../src/services/chain/chainSnapshotService.js';
import { createDatasetVersionRepository } from '../../src/services/datasetRefresh/datasetVersionRepository.js';
import { createMatchPowerupFeedbackGateway } from '../../src/realtime/matchPowerupFeedbackGateway.js';
import { createPowerupFeedbackAudienceService } from '../../src/services/matchPowerups/powerupFeedbackAudienceService.js';
import { createPowerupFallbackRecoveryService } from '../../src/services/matchPowerups/powerupFallbackRecoveryService.js';
import { createPowerupFeedbackService } from '../../src/services/matchPowerups/powerupFeedbackService.js';
import { createPowerupHistoryService } from '../../src/services/matchPowerups/powerupHistoryService.js';
import { createPowerupReconnectSyncService } from '../../src/services/matchPowerups/powerupReconnectSyncService.js';
import { TURN_REASON_CODE } from '../../src/api/errors/turnSubmissionErrors.js';
import { createConnectionValidationService } from '../../src/services/validation/connectionValidationService.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { createSourceRecord } from '../helpers/dataset-refresh-fixtures.js';
import { createFakeClock } from '../helpers/test-app.js';

test('chain snapshot service skips accepted submissions without ids and de-duplicates alternate usage keys', () => {
  const clock = createFakeClock('2026-04-01T12:00:00.000Z');
  const chainSnapshotService = createChainSnapshotService({
    clock,
    connectionExplanationService: {
      getStoredRecord() {
        return null;
      }
    },
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        if (submissionId !== 'submission-covered') {
          return null;
        }

        return {
          alternateContexts: [
            {
              gameType: 'playoff',
              seasonLabel: '2025-2026',
              teamDisplayName: 'Edmonton Oilers',
              teamId: '22'
            },
            {
              gameType: 'regular_season',
              seasonLabel: '2024-2025',
              teamDisplayName: 'San Jose Sharks',
              teamId: '31'
            }
          ],
          snapshot: {
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          }
        };
      }
    },
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-04-01T12:00:00.000Z',
          submissions: {
            ignoredMissingSubmissionId: {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-04-01T12:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1'
                }
              }
            },
            countedSubmission: {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-04-01T12:02:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  connectionExplanation: {
                    primaryExplanation: {
                      explanationText: 'Connection accepted through Edmonton in 2025-2026.',
                      gameType: 'regular_season',
                      seasonLabel: '2025-2026',
                      teamDisplayName: 'Edmonton Oilers',
                      teamId: '22'
                    }
                  }
                }
              },
              submissionId: 'submission-covered'
            }
          }
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(playerId) {
        return {
          displayName: playerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = chainSnapshotService.getSnapshot({
    matchId: 'match-coverage-chain-snapshot'
  });
  const explanationDetail = snapshot.entries[1].explanationDetail;

  assert.equal(explanationDetail.supportingRecords[0].numStrikes, 1);
  assert.equal(explanationDetail.supportingRecords[1].numStrikes, 1);
  assert.equal(explanationDetail.supportingRecords[2].numStrikes, 1);
});

test('dataset version repository exposes metadata helpers and clones list results', () => {
  const clock = createFakeClock('2026-04-01T12:00:00.000Z');
  const datasetVersionRepository = createDatasetVersionRepository({
    clock,
    maxDatasetStalenessHours: 24
  });

  datasetVersionRepository.seedPublishedDataset({
    datasetVersionId: 'dataset-report-coverage',
    publishedAt: '2026-04-01T12:00:00.000Z',
    publishedFromRefreshRunId: 'refresh-report-coverage',
    relationshipSnapshot: [
      createSourceRecord({
        playerAId: '8478402',
        playerBId: '8477934',
        supportingGameId: '2025021042',
        supportingTeamId: '22'
      })
    ],
    sourceCutoffAt: '2026-04-01T12:00:00.000Z',
    stalenessDeadlineAt: '2026-04-02T12:00:00.000Z'
  });

  const currentMetadata = datasetVersionRepository.getCurrentDatasetMetadataOrThrow();
  const byIdMetadata = datasetVersionRepository.getDatasetMetadataById('dataset-report-coverage');
  const listedDatasets = datasetVersionRepository.listPublishedDatasets();

  assert.equal(currentMetadata.datasetVersionId, 'dataset-report-coverage');
  assert.equal(byIdMetadata.datasetVersionId, 'dataset-report-coverage');
  assert.equal(
    listedDatasets.some((dataset) => dataset.datasetVersionId === 'dataset-report-coverage'),
    true
  );

  listedDatasets[0].datasetVersionId = 'mutated-list-entry';
  assert.notEqual(
    datasetVersionRepository.listPublishedDatasets()[0].datasetVersionId,
    'mutated-list-entry'
  );

  assert.throws(
    () => datasetVersionRepository.getDatasetMetadataById('dataset-report-coverage-missing'),
    /No published validation dataset exists/u
  );
});

test('dataset version metadata helpers throw when no published dataset rows remain', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });

  try {
    const datasetVersionRepository = createDatasetVersionRepository({
      clock: createFakeClock('2026-04-01T12:00:00.000Z'),
      db,
      maxDatasetStalenessHours: 24
    });

    db.prepare('DELETE FROM dataset_refresh_published_versions').run();

    assert.throws(
      () => datasetVersionRepository.getCurrentDatasetMetadata(),
      /No published validation dataset exists for the current active slot/u
    );
    assert.throws(
      () => datasetVersionRepository.getCurrentDatasetMetadataOrThrow(),
      /No published validation dataset exists for the current active slot/u
    );
  } finally {
    db.close();
  }
});

test('sqlite dataset version repository serializes malformed cloned snapshots as empty arrays', () => {
  const db = createSqliteConnection({
    databasePath: ':memory:'
  });
  const originalStructuredClone = global.structuredClone;

  try {
    const datasetVersionRepository = createDatasetVersionRepository({
      clock: createFakeClock('2026-04-01T12:00:00.000Z'),
      db,
      maxDatasetStalenessHours: 24
    });

    global.structuredClone = (value) =>
      Array.isArray(value) ? { malformedClone: true } : originalStructuredClone(value);

    datasetVersionRepository.seedPublishedDataset({
      datasetVersionId: 'dataset-malformed-snapshot',
      publishedAt: '2026-04-01T12:00:00.000Z',
      publishedFromRefreshRunId: 'refresh-malformed-snapshot',
      relationshipSnapshot: [
        createSourceRecord({
          playerAId: '8478402',
          playerBId: '8477934'
        })
      ],
      sourceCutoffAt: '2026-04-01T12:00:00.000Z',
      stalenessDeadlineAt: '2026-04-02T12:00:00.000Z'
    });

    const storedSnapshotRow = db
      .prepare('SELECT relationship_snapshot FROM dataset_refresh_published_versions WHERE dataset_version_id = ?')
      .get('dataset-malformed-snapshot');
    assert.equal(storedSnapshotRow.relationship_snapshot, '[]');
  } finally {
    global.structuredClone = originalStructuredClone;
    db.close();
  }
});

test('chain snapshot service treats non-array alternate contexts as empty while still counting snapshot usage', () => {
  const chainSnapshotService = createChainSnapshotService({
    clock: {
      now: () => new Date('2026-04-01T12:00:00.000Z')
    },
    connectionExplanationService: {
      getStoredRecord() {
        return null;
      }
    },
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        if (submissionId !== 'submission-snapshot-only') {
          return null;
        }

        return {
          alternateContexts: {
            seasonLabel: 'should-be-ignored'
          },
          snapshot: {
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Edmonton Oilers',
            teamId: '22'
          }
        };
      }
    },
    matchRuntimeService: {
      getMatch() {
        return {
          chainPlayerIds: ['8478402', '8477934'],
          createdAt: '2026-04-01T12:00:00.000Z',
          submissions: {
            acceptedSnapshotOnly: {
              outcome: 'accepted',
              participantId: 'participant-1',
              receivedAt: '2026-04-01T12:01:00.000Z',
              response: {
                body: {
                  canonicalPlayerId: '8477934',
                  chainEntryId: 'chain-entry-1',
                  connectionExplanation: {
                    primaryExplanation: {
                      explanationText: 'Connection accepted through Edmonton in 2025-2026.',
                      gameType: 'regular_season',
                      seasonLabel: '2025-2026',
                      teamDisplayName: 'Edmonton Oilers',
                      teamId: '22'
                    }
                  }
                }
              },
              submissionId: 'submission-snapshot-only'
            }
          }
        };
      }
    },
    playerRelationshipRepository: {
      findCanonicalPlayer(playerId) {
        return {
          displayName: playerId === '8478402' ? 'Connor McDavid' : 'Leon Draisaitl'
        };
      }
    }
  });

  const snapshot = chainSnapshotService.getSnapshot({
    matchId: 'match-chain-snapshot-only'
  });

  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords.length, 1);
  assert.equal(snapshot.entries[1].explanationDetail.supportingRecords[0].numStrikes, 1);
});

test('connection validation matches exact blocked seasons and ignores unrelated year-like strings', () => {
  function createValidationHarness(blockedCriterionValue) {
    const finalized = [];
    const service = createConnectionValidationService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      },
      connectionValidationPublisher: {
        publishValidationResult() {}
      },
      matchRuntimeService: {
        assertSubmissionContext() {
          return {
            blockedPlayerPolicies: [
              {
                blockedCriterionType: 'year',
                blockedCriterionValue,
                participantId: 'participant-1',
                turnId: 'turn-1'
              }
            ],
            chainPlayerIds: ['player-current'],
            currentPlayerId: 'player-current',
            turnId: 'turn-1'
          };
        },
        finalizeSubmission(input) {
          finalized.push(input.response);
          return {
            response: input.response
          };
        },
        getSubmission() {
          return null;
        },
        registerSubmission() {}
      },
      nhlEvidenceLookupService: {
        lookupEvidence() {
          return {
            qualifyingCandidates: [
              {
                supportingGameId: '2025021042',
                supportingGameType: 'regular_season',
                supportingSeasonLabel: '2025-2026',
                supportingTeamId: '31'
              }
            ]
          };
        }
      },
      playerIdentityResolutionService: {
        getCanonicalPlayerDisplayName() {
          return 'Current Player';
        },
        resolveSelectedCanonicalPlayer() {
          return {
            canonicalPlayerId: 'player-next',
            resolutionStatus: 'resolved'
          };
        }
      },
      teammateValidationService: {
        findTeammateEvidence() {
          return {
            qualifyingCandidates: [
              {
                supportingGameId: '2025021042',
                supportingGameType: 'regular_season',
                supportingSeasonLabel: '2025-2026',
                supportingTeamId: '31'
              }
            ],
            unsupportedLeagueCandidates: []
          };
        }
      },
      validationEvidenceService: {
        findBySubmissionId() {
          return null;
        },
        recordAcceptedEvidence() {
          return {
            evidenceSource: 'nhl_api',
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Some Team',
            teamId: '31'
          };
        }
      },
      validationLatencyMetricsService: {
        recordOutcome() {
          return null;
        }
      }
    });

    return {
      finalized,
      service
    };
  }

  const exactSeasonMatch = createValidationHarness('2025-2026');
  const exactSeasonResponse = exactSeasonMatch.service.submitConnection({
    matchId: 'match-season-exact',
    participantId: 'participant-1',
    submissionId: 'submission-season-exact',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });
  assert.equal(exactSeasonResponse.status, 409);
  assert.equal(exactSeasonResponse.body.validationStatus, 'rejected');

  const unrelatedStringMatch = createValidationHarness('spring-2025');
  const unrelatedStringResponse = unrelatedStringMatch.service.submitConnection({
    matchId: 'match-season-unrelated',
    participantId: 'participant-1',
    submissionId: 'submission-season-unrelated',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });
  assert.equal(unrelatedStringResponse.status, 200);
  assert.equal(unrelatedStringResponse.body.validationStatus, 'accepted');
});

test('connection validation reports plural exhausted team-year links and ignores null or non-array context records', () => {
  const finalizedResponses = [];
  const match = {
    blockedPlayerPolicies: [],
    chainPlayerIds: ['player-current'],
    currentPlayerId: 'player-current',
    submissions: {
      firstAccepted: {
        outcome: 'accepted',
        submissionId: 'submission-prior-1'
      },
      secondAccepted: {
        outcome: 'accepted',
        submissionId: 'submission-prior-2'
      },
      thirdAccepted: {
        outcome: 'accepted',
        submissionId: 'submission-prior-3'
      },
      nonArrayAlternateAccepted: {
        outcome: 'accepted',
        submissionId: 'submission-prior-non-array'
      }
    },
    turnId: 'turn-1'
  };
  const service = createConnectionValidationService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        if (submissionId === 'submission-prior-non-array') {
          return {
            alternateContexts: {
              seasonLabel: 'ignored-non-array'
            },
            snapshot: {
              seasonLabel: '2025-2026',
              teamDisplayName: '   ',
              teamId: '22'
            }
          };
        }

        return {
          alternateContexts: [
            {
              seasonLabel: '2024-2025',
              teamDisplayName: '   ',
              teamId: '31'
            }
          ],
          snapshot: {
            seasonLabel: '2025-2026',
            teamDisplayName: '   ',
            teamId: '22'
          }
        };
      },
      recordAcceptedConnectionMetadata() {
        throw new Error('recordAcceptedConnectionMetadata should not be reached for rejected submissions');
      }
    },
    connectionValidationPublisher: {
      publishValidationResult() {}
    },
    matchRuntimeService: {
      assertSubmissionContext() {
        return match;
      },
      finalizeSubmission(input) {
        finalizedResponses.push(input.response);
        return {
          response: input.response
        };
      },
      getSubmission() {
        return null;
      },
      registerSubmission() {}
    },
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      getCanonicalPlayerDisplayName() {
        return 'Current Player';
      },
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            null,
            {
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '22'
            },
            {
              supportingSeasonLabel: '2024-2025',
              supportingTeamId: '31'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    },
    validationEvidenceService: {
      findBySubmissionId() {
        return null;
      },
      getTeamDisplayName() {
        return null;
      },
      recordAcceptedEvidence() {
        throw new Error('recordAcceptedEvidence should not be reached for rejected submissions');
      }
    },
    validationLatencyMetricsService: {
      recordOutcome() {
        return null;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-usage-limit-plural',
    participantId: 'participant-1',
    submissionId: 'submission-new',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 409);
  assert.equal(response.body.validationStatus, 'rejected');
  assert.equal(response.body.errors[0].reasonCode, TURN_REASON_CODE.CONNECTION_USAGE_LIMIT_REACHED);
  assert.match(response.body.errors[0].message, /these connections have already been used 3 times/i);
  assert.match(response.body.errors[0].message, /22 2025-2026/i);
  assert.match(response.body.errors[0].message, /31 2024-2025/i);
  assert.equal(finalizedResponses.length, 1);
});

test('connection validation ignores missing metadata usage records and blank blocked-season candidates', () => {
  const finalized = [];
  const turnStatePayloads = [];
  const service = createConnectionValidationService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    connectionMetadataService: {
      getStoredRecord() {
        return null;
      },
      recordAcceptedConnectionMetadata() {
        return {
          primaryMetadata: {
            gameType: 'regular_season',
            seasonLabel: '2025-2026',
            teamDisplayName: 'Some Team',
            teamId: '31'
          },
          submissionId: 'submission-missing-metadata-block-policy'
        };
      }
    },
    connectionValidationPublisher: {
      publishValidationResult() {}
    },
    connectionExplanationService: {
      recordAcceptedConnectionExplanation() {
        return null;
      }
    },
    matchRuntimeService: {
      assertSubmissionContext() {
        return {
          blockedPlayerPolicies: [
            {
              blockedCriterionType: 'year',
              blockedCriterionValue: '2025',
              participantId: 'participant-1',
              turnId: 'turn-1'
            }
          ],
          chainPlayerIds: ['player-current'],
          currentPlayerId: 'player-current',
          submissions: {
            previousAccepted: {
              outcome: 'accepted',
              submissionId: 'accepted-without-metadata'
            }
          },
          turnId: 'turn-1'
        };
      },
      finalizeSubmission(input) {
        finalized.push(input.response);
        return {
          response: input.response
        };
      },
      updateAcceptedMatchState() {
        return {
          nextParticipantId: 'participant-2',
          paused: false,
          skippedParticipantIds: []
        };
      },
      getMatch(matchId) {
        return {
          activeTurnParticipantId: 'participant-1',
          currentPlayerId: 'player-current',
          matchId,
          participants: [
            {
              participantId: 'participant-1',
              role: 'registered_user'
            }
          ],
          turnId: 'turn-1',
          turnTimerSeconds: 30
        };
      },
      getSubmission() {
        return null;
      },
      registerSubmission() {}
    },
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '   ',
              supportingTeamId: '31'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      getCanonicalPlayerDisplayName() {
        return 'Current Player';
      },
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '   ',
              supportingTeamId: '31'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    },
    turnChannel: {
      publishTurnAdvance() {},
      publishTurnPause() {},
      publishTurnState({ payload }) {
        turnStatePayloads.push(payload);
      },
      publishValidationResult() {}
    },
    validationEvidenceService: {
      findBySubmissionId() {
        return null;
      },
      recordAcceptedEvidence() {
        return {
          evidenceSource: 'nhl_api',
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Some Team',
          teamId: '31'
        };
      }
    },
    validationLatencyMetricsService: {
      recordOutcome() {
        return null;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-missing-metadata-block-policy',
    participantId: 'participant-1',
    submissionId: 'submission-missing-metadata-block-policy',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(response.body.validationStatus, 'accepted');
  assert.equal(finalized.length, 1);
  assert.equal(turnStatePayloads[0].activePlayerName, 'Unknown player');
});

test('match runtime service keeps the active participant when turn advancement pauses the match', () => {
  const runtime = createMatchRuntimeService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    turnAdvanceService: {
      determineAdvance() {
        return {
          nextParticipantId: null,
          paused: true,
          skippedParticipantIds: ['participant-2']
        };
      }
    }
  });

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-runtime-paused',
    participants: [
      {
        participantId: 'participant-1',
        role: 'registered_user'
      },
      {
        participantId: 'participant-2',
        role: 'registered_user'
      }
    ],
    turnId: 'turn-1',
    turnSequence: 1
  });

  const snapshot = runtime.advanceTurnWithoutSubmission({
    matchId: 'match-runtime-paused',
    participantId: 'participant-1'
  });
  const match = runtime.getMatch('match-runtime-paused');

  assert.equal(snapshot.paused, true);
  assert.equal(snapshot.nextParticipantId, null);
  assert.deepEqual(snapshot.skippedParticipantIds, ['participant-2']);
  assert.equal(match.status, 'paused');
  assert.equal(match.activeTurnParticipantId, 'participant-1');
});

test('powerup feedback reconnect summary accepts snapshot input even when stateVersion is not an integer', () => {
  const feedbackService = createPowerupFeedbackService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    matchPowerupFeedbackGateway: createMatchPowerupFeedbackGateway(),
    powerupFallbackRecoveryService: createPowerupFallbackRecoveryService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      }
    }),
    powerupFeedbackAudienceService: createPowerupFeedbackAudienceService(),
    powerupHistoryService: createPowerupHistoryService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      }
    }),
    powerupReconnectSyncService: createPowerupReconnectSyncService({
      clock: {
        now() {
          return new Date('2026-04-01T12:00:00.000Z');
        }
      },
      matchPowerupFeedbackGateway: createMatchPowerupFeedbackGateway()
    })
  });

  const summary = feedbackService.getReconnectSummary({
    matchId: 'match-feedback-non-integer-version',
    participantId: 'participant-1',
    stateSnapshot: {
      turn: 7
    },
    stateVersion: Number.NaN
  });

  assert.equal(summary.stateSnapshot.turn, 7);
  assert.equal(summary.participantId, 'participant-1');
});

test('connection validation publishTurnState resolves active player labels from playerLabel when displayName is blank', () => {
  const turnStatePayloads = [];
  const service = createConnectionValidationService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    connectionMetadataService: {
      recordAcceptedConnectionMetadata() {
        return null;
      }
    },
    connectionValidationPublisher: {
      publishValidationResult() {}
    },
    matchRuntimeService: {
      assertSubmissionContext() {
        return {
          blockedPlayerPolicies: [],
          chainPlayerIds: ['player-current'],
          currentPlayerId: 'player-current',
          submissions: {},
          turnId: 'turn-1'
        };
      },
      finalizeSubmission(input) {
        return {
          response: input.response
        };
      },
      getMatch(matchId) {
        return {
          activeTurnParticipantId: 'participant-active',
          currentPlayerId: 'player-current',
          matchId,
          participants: [
            {
              displayName: 'Other Name',
              participantId: 'participant-other',
              playerLabel: 'Other Label',
              role: 'registered_user'
            },
            {
              displayName: '   ',
              participantId: 'participant-active',
              playerLabel: 'Resolved Label',
              role: 'registered_user'
            }
          ],
          turnId: 'turn-1',
          turnTimerSeconds: 30
        };
      },
      getSubmission() {
        return null;
      },
      registerSubmission() {},
      updateAcceptedMatchState() {
        return {
          nextParticipantId: 'participant-other',
          paused: false,
          skippedParticipantIds: []
        };
      }
    },
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '31'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      getCanonicalPlayerDisplayName() {
        return 'Current Player';
      },
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '31'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    },
    turnChannel: {
      publishTurnAdvance() {},
      publishTurnPause() {},
      publishTurnState({ payload }) {
        turnStatePayloads.push(payload);
      },
      publishValidationResult() {}
    },
    validationEvidenceService: {
      findBySubmissionId() {
        return null;
      },
      recordAcceptedEvidence() {
        return {
          evidenceSource: 'nhl_api',
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Some Team',
          teamId: '31'
        };
      }
    },
    validationLatencyMetricsService: {
      recordOutcome() {
        return null;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-active-player-label-fallback',
    participantId: 'participant-active',
    submissionId: 'submission-active-player-label-fallback',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(turnStatePayloads.length, 1);
  assert.equal(turnStatePayloads[0].activePlayerName, 'Resolved Label');
});

test('connection validation publishTurnState defaults active player name when match participants are missing', () => {
  const turnStatePayloads = [];
  const service = createConnectionValidationService({
    clock: {
      now() {
        return new Date('2026-04-01T12:00:00.000Z');
      }
    },
    connectionMetadataService: {
      recordAcceptedConnectionMetadata() {
        return null;
      }
    },
    connectionValidationPublisher: {
      publishValidationResult() {}
    },
    matchRuntimeService: {
      assertSubmissionContext() {
        return {
          blockedPlayerPolicies: [],
          chainPlayerIds: ['player-current'],
          currentPlayerId: 'player-current',
          submissions: {},
          turnId: 'turn-1'
        };
      },
      finalizeSubmission(input) {
        return {
          response: input.response
        };
      },
      getMatch(matchId) {
        return {
          activeTurnParticipantId: 'participant-missing',
          currentPlayerId: 'player-current',
          matchId,
          turnId: 'turn-1',
          turnTimerSeconds: 30
        };
      },
      getSubmission() {
        return null;
      },
      registerSubmission() {},
      updateAcceptedMatchState() {
        return {
          nextParticipantId: 'participant-next',
          paused: false,
          skippedParticipantIds: []
        };
      }
    },
    nhlEvidenceLookupService: {
      lookupEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '31'
            }
          ]
        };
      }
    },
    playerIdentityResolutionService: {
      getCanonicalPlayerDisplayName() {
        return 'Current Player';
      },
      resolveSelectedCanonicalPlayer() {
        return {
          canonicalPlayerId: 'player-next',
          resolutionStatus: 'resolved'
        };
      }
    },
    teammateValidationService: {
      findTeammateEvidence() {
        return {
          qualifyingCandidates: [
            {
              supportingGameId: '2025021042',
              supportingGameType: 'regular_season',
              supportingSeasonLabel: '2025-2026',
              supportingTeamId: '31'
            }
          ],
          unsupportedLeagueCandidates: []
        };
      }
    },
    turnChannel: {
      publishTurnAdvance() {},
      publishTurnPause() {},
      publishTurnState({ payload }) {
        turnStatePayloads.push(payload);
      },
      publishValidationResult() {}
    },
    validationEvidenceService: {
      findBySubmissionId() {
        return null;
      },
      recordAcceptedEvidence() {
        return {
          evidenceSource: 'nhl_api',
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Some Team',
          teamId: '31'
        };
      }
    },
    validationLatencyMetricsService: {
      recordOutcome() {
        return null;
      }
    }
  });

  const response = service.submitConnection({
    matchId: 'match-missing-participants-fallback',
    participantId: 'participant-current',
    submissionId: 'submission-missing-participants-fallback',
    submittedCanonicalPlayerId: 'player-next',
    submittedPlayerText: 'Player Next',
    turnId: 'turn-1'
  });

  assert.equal(response.status, 202);
  assert.equal(turnStatePayloads.length, 1);
  assert.equal(turnStatePayloads[0].activePlayerName, 'Unknown player');
});
