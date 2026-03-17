/* Purpose: Cover UC-39 explanation models, repository behavior, access control, channel delivery, API controllers, and service edge cases. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAcceptedConnectionExplanationSnapshot,
  createLiveAcceptedExplanationResult,
  createSupportingEvidenceRecord,
  normalizeMissingExplanationFields
} from '../../src/models/connectionExplanationModels.js';
import {
  createExplanationWarningRecord,
  createMatchHistoryExplanationEntry,
  createSupportingRecordView
} from '../../src/models/connectionExplanationViewModels.js';
import { createConnectionExplanationHistoryApi } from '../../src/api/connectionExplanationHistoryApi.js';
import { createConnectionExplanationSupportingRecordsApi } from '../../src/api/connectionExplanationSupportingRecordsApi.js';
import { createConnectionExplanationAccessService } from '../../src/services/connectionExplanationAccessService.js';
import { createConnectionExplanationRepository } from '../../src/services/connectionExplanationRepository.js';
import { createConnectionExplanationService } from '../../src/services/connectionExplanationService.js';
import { createConnectionExplanationChannel } from '../../src/realtime/connectionExplanationChannel.js';

function createClock(iso = '2026-03-16T12:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

function createMetadataRecord(overrides = {}) {
  return {
    alternateContexts: overrides.alternateContexts ?? [],
    historyEntry: overrides.historyEntry ?? {
      historyEntryId: 'history-entry-1',
      submissionId: overrides.submissionId ?? 'submission-1'
    },
    liveResult: overrides.liveResult ?? {
      liveResultId: 'live-result-1',
      submissionId: overrides.submissionId ?? 'submission-1'
    },
    snapshot: {
      acceptedPlayerId: overrides.acceptedPlayerId ?? '8477934',
      displayedAt: overrides.displayedAt ?? '2026-03-16T12:00:00.000Z',
      gameType: overrides.gameType ?? 'regular_season',
      matchId: overrides.matchId ?? 'match-1',
      metadataSnapshotId: overrides.metadataSnapshotId ?? 'metadata-snapshot-1',
      missingFields: overrides.missingFields ?? [],
      seasonLabel: 'seasonLabel' in overrides ? overrides.seasonLabel : '2025-2026',
      submissionId: overrides.submissionId ?? 'submission-1',
      teamDisplayName:
        'teamDisplayName' in overrides ? overrides.teamDisplayName : 'Edmonton Oilers',
      teamId: 'teamId' in overrides ? overrides.teamId : '22',
      turnId: overrides.turnId ?? 'turn-1'
    }
  };
}

test('connection explanation models normalize fields and view-model defaults', () => {
  const snapshot = createAcceptedConnectionExplanationSnapshot({
    acceptedPlayerId: '8477934',
    completenessStatus: 'incomplete',
    displayedAt: '2026-03-16T12:00:00.000Z',
    explanationText: '  ',
    gameType: null,
    matchId: 'match-1',
    missingFields: ['explanation_text', 'game_type', 'unknown', 'team'],
    seasonLabel: null,
    submissionId: 'submission-1',
    teamDisplayName: '  ',
    teamId: null,
    turnId: 'turn-1'
  });
  const supportingEvidenceRecord = createSupportingEvidenceRecord({
    acceptedPlayerId: '8477934',
    gameType: 'regular_season',
    matchId: 'match-1',
    seasonLabel: '2025-2026',
    submissionId: 'submission-1',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22'
  });
  const liveResult = createLiveAcceptedExplanationResult({
    acceptedPlayerId: '8477934',
    additionalSupportingRecordCount: 2,
    matchId: 'match-1',
    primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
    publishedAt: '2026-03-16T12:00:01.000Z',
    submissionId: 'submission-1'
  });
  const supportingRecord = createSupportingRecordView({
    explanationSnapshotId: snapshot.explanationSnapshotId,
    explanationText: null,
    gameType: null,
    isPrimary: true,
    recordOrder: 1,
    seasonLabel: null,
    teamDisplayName: null,
    teamId: null
  });
  const warningRecord = createExplanationWarningRecord({
    explanationSnapshotId: snapshot.explanationSnapshotId,
    missingFields: ['team', 'season'],
    recordedAt: '2026-03-16T12:00:01.000Z',
    warningText: 'Warning.',
    warningType: 'explanation_incomplete'
  });
  const historyEntry = createMatchHistoryExplanationEntry({
    matchId: 'match-1',
    primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
    submissionId: 'submission-1'
  });

  assert.deepEqual(normalizeMissingExplanationFields(['season', 'team']), ['team', 'season']);
  assert.deepEqual(snapshot.missingFields, ['team', 'game_type', 'explanation_text']);
  assert.equal(snapshot.explanationText, null);
  assert.equal(supportingEvidenceRecord.retrievedAfterAcceptance, true);
  assert.equal(liveResult.nextTurnReady, true);
  assert.equal(supportingRecord.supportingRecordViewId.length > 0, true);
  assert.equal(warningRecord.issueStatus, 'open');
  assert.equal(historyEntry.historyVisibility, 'authorized_match_participants');
});

test('connection explanation repository stores records and summarizes latency observations', () => {
  const repository = createConnectionExplanationRepository();
  const emptySummary = repository.getLatencySummary();
  const snapshot = createAcceptedConnectionExplanationSnapshot({
    acceptedPlayerId: '8477934',
    completenessStatus: 'complete',
    displayedAt: '2026-03-16T12:00:00.000Z',
    explanationText: 'Connection accepted.',
    gameType: 'regular_season',
    matchId: 'match-1',
    missingFields: [],
    seasonLabel: '2025-2026',
    submissionId: 'submission-1',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22',
    turnId: 'turn-1'
  });
  repository.saveAcceptedExplanation({
    historyEntry: createMatchHistoryExplanationEntry({
      matchId: 'match-1',
      primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
      submissionId: 'submission-1'
    }),
    liveResult: createLiveAcceptedExplanationResult({
      acceptedPlayerId: '8477934',
      additionalSupportingRecordCount: 0,
      matchId: 'match-1',
      primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
      publishedAt: '2026-03-16T12:00:00.000Z',
      submissionId: 'submission-1'
    }),
    snapshot,
    supportingEvidenceRecord: createSupportingEvidenceRecord({
      acceptedPlayerId: '8477934',
      gameType: 'regular_season',
      matchId: 'match-1',
      seasonLabel: '2025-2026',
      submissionId: 'submission-1',
      teamDisplayName: 'Edmonton Oilers',
      teamId: '22'
    }),
    supportingRecords: []
  });
  repository.recordLatencyObservation({
    acceptedAt: '2026-03-16T12:00:00.000Z',
    displayLatencyMs: 500,
    publishedAt: '2026-03-16T12:00:00.500Z',
    submissionId: 'submission-1'
  });
  repository.recordLatencyObservation({
    acceptedAt: '2026-03-16T12:00:00.000Z',
    displayLatencyMs: 1500,
    publishedAt: '2026-03-16T12:00:01.500Z',
    submissionId: 'submission-2'
  });

  assert.equal(emptySummary.totalCount, 0);
  assert.equal(repository.getAcceptedExplanationRecord('missing-submission'), null);
  assert.equal(repository.getAcceptedExplanationRecord('submission-1')?.snapshot.teamId, '22');
  assert.equal(repository.getLatencySummary().withinThresholdCount, 1);
});

test('connection explanation access service allows admin review and blocks participant-less non-admin requests', () => {
  const accessService = createConnectionExplanationAccessService({
    matchRuntimeService: {
      authorizeParticipantActor() {
        return {
          actor: { role: 'registered_user' }
        };
      },
      getSubmission(_matchId, submissionId) {
        return submissionId === 'submission-1' ? { outcome: 'accepted', submissionId } : null;
      }
    }
  });

  assert.equal(
    accessService.assertCanViewSubmissionExplanation({
      actor: { role: 'admin' },
      matchId: 'match-1',
      participantId: null,
      submissionId: 'submission-1'
    }).submission.submissionId,
    'submission-1'
  );
  assert.throws(
    () =>
      accessService.assertCanViewSubmissionExplanation({
        actor: { role: 'registered_user' },
        matchId: 'match-1',
        participantId: null,
        submissionId: 'submission-1'
      }),
    /authorized match participant identifier is required/u
  );
  assert.throws(
    () =>
      accessService.assertCanViewSubmissionExplanation({
        actor: { role: 'admin' },
        matchId: 'match-1',
        participantId: null,
        submissionId: 'missing-submission'
      }),
    /accepted connection explanation exists/u
  );
});

test('connection explanation API controllers return results and forward service failures', () => {
  const statuses = [];
  const bodies = [];
  const supportingParticipantIds = [];
  const historyApi = createConnectionExplanationHistoryApi({
    connectionExplanationService: {
      getHistoricalExplanation() {
        return {
          body: {
            submissionId: 'submission-1'
          },
          status: 200
        };
      }
    }
  });
  const supportingApi = createConnectionExplanationSupportingRecordsApi({
    connectionExplanationService: {
      getSupportingRecords({ participantId }) {
        supportingParticipantIds.push(participantId);
        return {
          body: {
            supportingRecords: []
          },
          status: 200
        };
      }
    }
  });

  historyApi.get(
    {
      matchActor: { role: 'registered_user' },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1',
        submissionId: 'submission-1'
      }
    },
    {
      json(body) {
        bodies.push(body);
      },
      status(status) {
        statuses.push(status);
        return this;
      }
    },
    () => {}
  );
  supportingApi.get(
    {
      matchActor: { role: 'admin' },
      matchParticipant: null,
      params: {
        matchId: 'match-1',
        submissionId: 'submission-1'
      }
    },
    {
      json(body) {
        bodies.push(body);
      },
      status(status) {
        statuses.push(status);
        return this;
      }
    },
    () => {}
  );
  supportingApi.get(
    {
      matchActor: { role: 'registered_user' },
      matchParticipant: {
        participantId: 'participant-1'
      },
      params: {
        matchId: 'match-1',
        submissionId: 'submission-1'
      }
    },
    {
      json(body) {
        bodies.push(body);
      },
      status(status) {
        statuses.push(status);
        return this;
      }
    },
    () => {}
  );

  const forwardedErrors = [];
  createConnectionExplanationHistoryApi({
    connectionExplanationService: {
      getHistoricalExplanation() {
        throw new Error('history boom');
      }
    }
  }).get(
    {
      matchActor: { role: 'registered_user' },
      matchParticipant: null,
      params: {
        matchId: 'match-1',
        submissionId: 'submission-1'
      }
    },
    {
      json() {},
      status() {
        return this;
      }
    },
    (error) => {
      forwardedErrors.push(error.message);
    }
  );

  assert.deepEqual(statuses, [200, 200, 200]);
  assert.deepEqual(bodies, [
    { submissionId: 'submission-1' },
    { supportingRecords: [] },
    { supportingRecords: [] }
  ]);
  assert.deepEqual(supportingParticipantIds, [null, 'participant-1']);
  assert.deepEqual(forwardedErrors, ['history boom']);
});

test('connection explanation channel publishes cloned payloads and unsubscribes listeners cleanly', () => {
  const channel = createConnectionExplanationChannel();
  const receivedPayloads = [];
  const unsubscribe = channel.subscribe('match-1', (payload) => {
    receivedPayloads.push(payload);
  });

  channel.publishAcceptedConnectionExplanation({
    matchId: 'match-1',
    payload: {
      submissionId: 'submission-1'
    }
  });
  unsubscribe();
  channel.publishAcceptedConnectionExplanation({
    matchId: 'match-1',
    payload: {
      submissionId: 'submission-2'
    }
  });

  assert.deepEqual(receivedPayloads, [{ submissionId: 'submission-1' }]);
  assert.equal(channel.listPublishedEvents('match-1').length, 2);
  channel.clear();
  assert.deepEqual(channel.listPublishedEvents('match-1'), []);
});

test('connection explanation service records complete and warning snapshots and enforces accepted-only retrieval', () => {
  const repository = createConnectionExplanationRepository();
  const metadataRecord = createMetadataRecord({
    alternateContexts: [
      {
        gameType: 'playoff',
        seasonLabel: '2024-2025',
        teamDisplayName: 'Toronto Maple Leafs',
        teamId: '10'
      }
    ]
  });
  const metadataBySubmission = new Map([['submission-1', metadataRecord]]);
  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: repository,
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        return metadataBySubmission.get(submissionId) ?? null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  const livePayload = service.recordAcceptedConnectionExplanation({
    acceptedPlayerId: '8477934',
    connectionMetadata: {
      submissionId: 'submission-1'
    },
    evidenceReference: {
      gameType: 'regular_season',
      seasonLabel: '2025-2026',
      teamDisplayName: 'Edmonton Oilers',
      teamId: '22'
    },
    matchId: 'match-1',
    qualifyingCandidates: [],
    submissionId: 'submission-1',
    turnId: 'turn-1',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });
  const supportingRecords = service.getSupportingRecords({
    actor: {
      role: 'registered_user'
    },
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1'
  });
  const history = service.getHistoricalExplanation({
    actor: {
      role: 'registered_user'
    },
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-1'
  });

  assert.equal(livePayload.primaryExplanation.completenessStatus, 'complete');
  assert.match(livePayload.primaryExplanation.explanationText, /connection accepted/i);
  assert.equal(supportingRecords.body.supportingRecords.length, 1);
  assert.equal(history.body.matchesLiveAcceptedSnapshot, true);
  assert.equal(service.getLatencySummary().totalCount, 1);
  assert.equal(service.listLatencyObservations().length, 1);

  const missingMetadataService = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: createConnectionExplanationRepository(),
    connectionMetadataService: {
      getStoredRecord() {
        return null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  assert.throws(
    () =>
      missingMetadataService.getHistoricalExplanation({
        actor: { role: 'registered_user' },
        matchId: 'missing-match',
        participantId: 'participant-1',
        submissionId: 'missing-submission'
      }),
    /accepted connection explanation exists/u
  );

  const rejectedService = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'rejected'
          }
        };
      }
    },
    connectionExplanationRepository: createConnectionExplanationRepository(),
    connectionMetadataService: {
      getStoredRecord() {
        return null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  assert.throws(
    () =>
      rejectedService.getSupportingRecords({
        actor: { role: 'registered_user' },
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-1'
      }),
    /accepted connection explanation exists/u
  );
});

test('connection explanation service emits incomplete and unavailable warning payloads from metadata fallbacks', () => {
  const repository = createConnectionExplanationRepository();
  const metadataBySubmission = new Map([
    [
      'submission-incomplete',
      createMetadataRecord({
        gameType: null,
        missingFields: ['game_type'],
        submissionId: 'submission-incomplete'
      })
    ],
    [
      'submission-unavailable',
      createMetadataRecord({
        gameType: null,
        missingFields: ['team', 'season', 'game_type'],
        seasonLabel: null,
        submissionId: 'submission-unavailable',
        teamDisplayName: null,
        teamId: null
      })
    ]
  ]);
  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: repository,
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        return metadataBySubmission.get(submissionId) ?? null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  const incomplete = service.recordAcceptedConnectionExplanation({
    acceptedPlayerId: '8477934',
    evidenceReference: {
      gameType: null,
      seasonLabel: '2025-2026',
      teamDisplayName: 'Edmonton Oilers',
      teamId: '22'
    },
    matchId: 'match-1',
    qualifyingCandidates: [],
    submissionId: 'submission-incomplete',
    turnId: 'turn-1',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });
  const unavailable = service.recordAcceptedConnectionExplanation({
    acceptedPlayerId: '8477934',
    evidenceReference: {
      gameType: null,
      seasonLabel: null,
      teamDisplayName: null,
      teamId: null
    },
    matchId: 'match-1',
    qualifyingCandidates: [],
    submissionId: 'submission-unavailable',
    turnId: 'turn-2',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });

  assert.equal(incomplete.primaryExplanation.completenessStatus, 'incomplete');
  assert.match(incomplete.transparencyWarning, /could not be produced|unavailable/i);
  assert.equal(unavailable.primaryExplanation.explanationText, null);
  assert.match(unavailable.transparencyWarning, /could not be produced/i);
});

test('connection explanation service raises unavailable when metadata cannot be materialized after acceptance', () => {
  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: createConnectionExplanationRepository(),
    connectionMetadataService: {
      getStoredRecord() {
        return null;
      },
      recordAcceptedConnectionMetadata() {
        return null;
      }
    }
  });

  assert.throws(
    () =>
      service.recordAcceptedConnectionExplanation({
        acceptedPlayerId: '8477934',
        connectionMetadata: null,
        evidenceReference: {
          gameType: 'regular_season',
          seasonLabel: '2025-2026',
          teamDisplayName: 'Edmonton Oilers',
          teamId: '22'
        },
        matchId: 'match-1',
        qualifyingCandidates: [],
        submissionId: 'submission-missing-metadata',
        turnId: 'turn-1',
        validatedAt: '2026-03-16T12:00:00.000Z'
      }),
    /could not be recorded/u
  );
});

test('connection explanation service hydrates missing stored explanations from accepted metadata on read', () => {
  const repository = createConnectionExplanationRepository();
  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: repository,
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        if (submissionId !== 'submission-hydrated') {
          return null;
        }

        return createMetadataRecord({
          alternateContexts: [
            {
              gameType: 'playoff',
              seasonLabel: '2024-2025',
              teamDisplayName: 'Toronto Maple Leafs',
              teamId: '10'
            }
          ],
          matchId: 'match-1',
          submissionId
        });
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  const history = service.getHistoricalExplanation({
    actor: { role: 'registered_user' },
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-hydrated'
  });
  const stored = repository.getAcceptedExplanationRecord('submission-hydrated');

  assert.equal(history.status, 200);
  assert.equal(history.body.submissionId, 'submission-hydrated');
  assert.equal(history.body.additionalSupportingRecordCount, 1);
  assert.match(history.body.primaryExplanation.explanationText, /connection accepted/i);
  assert.equal(stored?.snapshot.submissionId, 'submission-hydrated');
});

test('connection explanation service marks explanation-text-only gaps as unavailable and falls back to clock/empty-context defaults', () => {
  const repository = createConnectionExplanationRepository();
  const metadataRecord = createMetadataRecord({
    gameType: 'regular_season',
    matchId: 'match-1',
    missingFields: [],
    seasonLabel: '2025-2026',
    submissionId: 'submission-explanation-only',
    teamDisplayName: null,
    teamId: null
  });
  delete metadataRecord.alternateContexts;
  metadataRecord.snapshot.displayedAt = null;

  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: repository,
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        return submissionId === 'submission-explanation-only' ? metadataRecord : null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  const livePayload = service.recordAcceptedConnectionExplanation({
    acceptedPlayerId: '8477934',
    connectionMetadata: null,
    evidenceReference: {
      gameType: 'regular_season',
      seasonLabel: '2025-2026',
      teamDisplayName: null,
      teamId: null
    },
    matchId: 'match-1',
    qualifyingCandidates: [],
    submissionId: 'submission-explanation-only',
    turnId: 'turn-1',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });
  const stored = repository.getAcceptedExplanationRecord('submission-explanation-only');

  assert.equal(livePayload.primaryExplanation.completenessStatus, 'incomplete');
  assert.deepEqual(livePayload.primaryExplanation.missingFields, ['explanation_text']);
  assert.match(livePayload.transparencyWarning, /could not be produced/i);
  assert.equal(stored?.snapshot.displayedAt, '2026-03-16T12:00:00.000Z');
  assert.equal(stored?.supportingRecords.length, 1);
});

test('connection explanation service builds primary explanation text from teamId when team name is unavailable', () => {
  const repository = createConnectionExplanationRepository();
  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: repository,
    connectionMetadataService: {
      getStoredRecord(submissionId) {
        return submissionId === 'submission-team-id-fallback'
          ? createMetadataRecord({
              matchId: 'match-1',
              seasonLabel: '2025-2026',
              submissionId,
              teamDisplayName: null,
              teamId: '22'
            })
          : null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  const livePayload = service.recordAcceptedConnectionExplanation({
    acceptedPlayerId: '8477934',
    connectionMetadata: null,
    evidenceReference: {
      gameType: 'regular_season',
      seasonLabel: '2025-2026',
      teamDisplayName: null,
      teamId: '22'
    },
    matchId: 'match-1',
    qualifyingCandidates: [],
    submissionId: 'submission-team-id-fallback',
    turnId: 'turn-1',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });

  assert.match(livePayload.primaryExplanation.explanationText, /teammates on 22 during the 2025-2026 regular season/i);
});

test('connection explanation supporting-record response falls back to snapshot when repository lacks a primary supporting record', () => {
  const repository = createConnectionExplanationRepository();
  const snapshot = createAcceptedConnectionExplanationSnapshot({
    acceptedPlayerId: '8477934',
    completenessStatus: 'complete',
    displayedAt: '2026-03-16T12:00:00.000Z',
    explanationText: 'Connection accepted.',
    gameType: 'regular_season',
    matchId: 'match-1',
    missingFields: [],
    seasonLabel: '2025-2026',
    submissionId: 'submission-no-primary-record',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22',
    turnId: 'turn-1'
  });
  repository.saveAcceptedExplanation({
    historyEntry: createMatchHistoryExplanationEntry({
      historyEntryId: 'history-entry-no-primary',
      matchId: 'match-1',
      primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
      submissionId: snapshot.submissionId
    }),
    liveResult: createLiveAcceptedExplanationResult({
      acceptedPlayerId: snapshot.acceptedPlayerId,
      additionalSupportingRecordCount: 0,
      historyRecorded: true,
      liveResultId: 'live-result-no-primary',
      matchId: snapshot.matchId,
      nextTurnReady: true,
      participantAudience: 'all_active_participants',
      primaryExplanationSnapshotId: snapshot.explanationSnapshotId,
      publishedAt: snapshot.displayedAt,
      submissionId: snapshot.submissionId
    }),
    snapshot,
    supportingEvidenceRecord: createSupportingEvidenceRecord({
      acceptedPlayerId: snapshot.acceptedPlayerId,
      gameType: snapshot.gameType,
      matchId: snapshot.matchId,
      seasonLabel: snapshot.seasonLabel,
      submissionId: snapshot.submissionId,
      supportingEvidenceRecordId: 'evidence-no-primary',
      teamDisplayName: snapshot.teamDisplayName,
      teamId: snapshot.teamId
    }),
    supportingRecords: [],
    warningRecord: null
  });
  const service = createConnectionExplanationService({
    clock: createClock(),
    connectionExplanationAccessService: {
      assertCanViewSubmissionExplanation() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionExplanationRepository: repository,
    connectionMetadataService: {
      getStoredRecord() {
        return null;
      },
      recordAcceptedConnectionMetadata() {
        return {};
      }
    }
  });

  const response = service.getSupportingRecords({
    actor: { role: 'registered_user' },
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'submission-no-primary-record'
  });

  assert.equal(response.status, 200);
  assert.equal(response.body.primaryExplanation.teamDisplayName, 'Edmonton Oilers');
  assert.equal(response.body.primaryExplanation.explanationText, 'Connection accepted.');
  assert.deepEqual(response.body.supportingRecords, []);
});
