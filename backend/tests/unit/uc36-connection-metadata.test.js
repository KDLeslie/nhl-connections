/* Purpose: Cover UC-36 metadata models, repository behavior, access control, channel delivery, and service edge cases. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  createAcceptedConnectionMetadataSnapshot,
  createLiveAcceptedMetadataResult,
  createMatchHistoryMetadataEntry,
  normalizeMissingMetadataFields
} from '../../src/models/connectionMetadataModels.js';
import {
  createAlternateEvidenceContext,
  createMetadataReviewFlag
} from '../../src/models/connectionMetadataContextModels.js';
import { createConnectionMetadataContextsApi } from '../../src/api/connectionMetadataContextsApi.js';
import { createConnectionMetadataAccessService } from '../../src/services/connectionMetadataAccessService.js';
import { createConnectionMetadataRepository } from '../../src/services/connectionMetadataRepository.js';
import { createConnectionMetadataService } from '../../src/services/connectionMetadataService.js';
import { createConnectionMetadataChannel } from '../../src/realtime/connectionMetadataChannel.js';

function createClock(iso = '2026-03-16T12:00:00.000Z') {
  return {
    now() {
      return new Date(iso);
    }
  };
}

test('connection metadata models normalize missing fields and derive review reasons', () => {
  const snapshot = createAcceptedConnectionMetadataSnapshot({
    acceptedPlayerId: '8477934',
    completenessStatus: 'incomplete',
    displayedAt: '2026-03-16T12:00:00.000Z',
    gameType: null,
    matchId: 'match-1',
    missingFields: ['game_type', 'unknown', 'team'],
    seasonLabel: null,
    submissionId: 'submission-1',
    teamDisplayName: '  ',
    teamId: null,
    transparencyNoticeText: 'Connection accepted. Metadata is incomplete because team, game type are unavailable.',
    turnId: 'turn-1'
  });
  const liveResult = createLiveAcceptedMetadataResult({
    acceptedPlayerId: '8477934',
    alternateContextCount: 1,
    matchId: 'match-1',
    primaryMetadataSnapshotId: snapshot.metadataSnapshotId,
    publishedAt: '2026-03-16T12:00:01.000Z',
    submissionId: 'submission-1'
  });
  const historyEntry = createMatchHistoryMetadataEntry({
    matchId: 'match-1',
    primaryMetadataSnapshotId: snapshot.metadataSnapshotId,
    submissionId: 'submission-1'
  });
  const alternateContext = createAlternateEvidenceContext({
    contextOrder: 1,
    gameType: 'regular_season',
    metadataSnapshotId: snapshot.metadataSnapshotId,
    seasonLabel: '2025-2026',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22'
  });
  const reviewFlag = createMetadataReviewFlag({
    metadataSnapshotId: snapshot.metadataSnapshotId,
    missingFields: ['team', 'game_type'],
    recordedAt: '2026-03-16T12:00:01.000Z'
  });
  const missingTeamReviewFlag = createMetadataReviewFlag({
    metadataSnapshotId: snapshot.metadataSnapshotId,
    missingFields: ['team'],
    recordedAt: '2026-03-16T12:00:01.000Z'
  });
  const missingGameTypeReviewFlag = createMetadataReviewFlag({
    metadataSnapshotId: snapshot.metadataSnapshotId,
    missingFields: ['game_type'],
    recordedAt: '2026-03-16T12:00:01.000Z'
  });
  const normalizedAlternateContext = createAlternateEvidenceContext({
    contextOrder: 2,
    gameType: 'playoff',
    metadataSnapshotId: snapshot.metadataSnapshotId,
    seasonLabel: '2024-2025',
    teamDisplayName: '   ',
    teamId: '   '
  });

  assert.deepEqual(normalizeMissingMetadataFields(['season', 'team']), ['team', 'season']);
  assert.deepEqual(snapshot.missingFields, ['team', 'game_type']);
  assert.equal(liveResult.historyRecorded, true);
  assert.equal(historyEntry.historyVisibility, 'authorized_match_participants');
  assert.equal(alternateContext.isPrimary, false);
  assert.equal(normalizedAlternateContext.teamDisplayName, null);
  assert.equal(normalizedAlternateContext.teamId, null);
  assert.equal(reviewFlag.reasonCode, 'multiple_missing_fields');
  assert.equal(missingTeamReviewFlag.reasonCode, 'missing_team');
  assert.equal(missingGameTypeReviewFlag.reasonCode, 'missing_game_type');
});

test('connection metadata repository stores records and summarizes empty or populated latency samples', () => {
  const repository = createConnectionMetadataRepository();
  const emptySummary = repository.getLatencySummary();
  const snapshot = createAcceptedConnectionMetadataSnapshot({
    acceptedPlayerId: '8477934',
    completenessStatus: 'complete',
    displayedAt: '2026-03-16T12:00:00.000Z',
    gameType: 'regular_season',
    matchId: 'match-1',
    missingFields: [],
    seasonLabel: '2025-2026',
    submissionId: 'submission-1',
    teamDisplayName: 'Edmonton Oilers',
    teamId: '22',
    turnId: 'turn-1'
  });
  repository.saveAcceptedMetadata({
    alternateContexts: [],
    historyEntry: createMatchHistoryMetadataEntry({
      matchId: 'match-1',
      primaryMetadataSnapshotId: snapshot.metadataSnapshotId,
      submissionId: 'submission-1'
    }),
    liveResult: createLiveAcceptedMetadataResult({
      acceptedPlayerId: '8477934',
      alternateContextCount: 0,
      matchId: 'match-1',
      primaryMetadataSnapshotId: snapshot.metadataSnapshotId,
      publishedAt: '2026-03-16T12:00:00.000Z',
      submissionId: 'submission-1'
    }),
    snapshot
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
  assert.equal(repository.getAcceptedMetadataRecord('missing-submission'), null);
  assert.equal(repository.getAcceptedMetadataRecord('submission-1')?.snapshot.teamId, '22');
  assert.equal(repository.getLatencySummary().withinThresholdCount, 1);
});

test('connection metadata access service allows admin review and blocks participant-less non-admin requests', () => {
  const accessService = createConnectionMetadataAccessService({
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
    accessService.assertCanViewSubmissionMetadata({
      actor: { role: 'admin' },
      matchId: 'match-1',
      participantId: null,
      submissionId: 'submission-1'
    }).submission.submissionId,
    'submission-1'
  );
  assert.throws(
    () =>
      accessService.assertCanViewSubmissionMetadata({
        actor: { role: 'registered_user' },
        matchId: 'match-1',
        participantId: null,
        submissionId: 'submission-1'
      }),
    /authorized match participant identifier is required/u
  );
  assert.throws(
    () =>
      accessService.assertCanViewSubmissionMetadata({
        actor: { role: 'admin' },
        matchId: 'match-1',
        participantId: null,
        submissionId: 'missing-submission'
      }),
    /accepted connection metadata exists/u
  );
});

test('connection metadata contexts API returns results and forwards service failures', () => {
  const successStatuses = [];
  const successBodies = [];
  const controller = createConnectionMetadataContextsApi({
    connectionMetadataService: {
      getAlternateContexts() {
        return {
          body: { alternateContexts: [] },
          status: 200
        };
      }
    }
  });

  controller.get(
    {
      matchActor: { role: 'registered_user' },
      matchParticipant: null,
      params: {
        matchId: 'match-1',
        submissionId: 'submission-1'
      }
    },
    {
      json(body) {
        successBodies.push(body);
      },
      status(status) {
        successStatuses.push(status);
        return this;
      }
    },
    () => {}
  );

  const forwardedErrors = [];
  createConnectionMetadataContextsApi({
    connectionMetadataService: {
      getAlternateContexts() {
        throw new Error('context boom');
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

  assert.deepEqual(successStatuses, [200]);
  assert.deepEqual(successBodies, [{ alternateContexts: [] }]);
  assert.deepEqual(forwardedErrors, ['context boom']);
});

test('connection metadata channel publishes cloned payloads and unsubscribes listeners cleanly', () => {
  const channel = createConnectionMetadataChannel();
  const receivedPayloads = [];
  const unsubscribe = channel.subscribe('match-1', (payload) => {
    receivedPayloads.push(payload);
  });

  channel.publishAcceptedConnectionMetadata({
    matchId: 'match-1',
    payload: {
      submissionId: 'submission-1'
    }
  });
  unsubscribe();
  channel.publishAcceptedConnectionMetadata({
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

test('connection metadata service records incomplete snapshots, deduplicates alternates, and rejects non-accepted replay lookups', () => {
  const repository = createConnectionMetadataRepository();
  const service = createConnectionMetadataService({
    clock: createClock(),
    connectionMetadataAccessService: {
      assertCanViewSubmissionMetadata() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionMetadataRepository: repository,
    validationEvidenceService: {
      getTeamDisplayName(teamId) {
        return teamId === '22' ? 'Edmonton Oilers' : 'Toronto Maple Leafs';
      }
    }
  });

  const livePayload = service.recordAcceptedConnectionMetadata({
    acceptedPlayerId: '8477934',
    evidenceReference: {
      gameType: undefined,
      seasonLabel: undefined,
      teamDisplayName: null,
      teamId: '22'
    },
    matchId: 'match-1',
    qualifyingCandidates: [
      {
        supportingGameId: 'a',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'b',
        supportingGameType: 'regular_season',
        supportingSeasonLabel: '2025-2026',
        supportingTeamId: '22'
      },
      {
        supportingGameId: 'c',
        supportingGameType: 'playoff',
        supportingSeasonLabel: '2024-2025',
        supportingTeamId: '10'
      }
    ],
    submissionId: 'submission-1',
    turnId: 'turn-1',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });

  assert.deepEqual(livePayload.primaryMetadata.missingFields, ['season', 'game_type']);
  assert.equal(service.getStoredRecord('submission-1')?.alternateContexts.length, 2);
  assert.equal(service.getLatencySummary().totalCount, 1);
  assert.equal(service.listLatencyObservations().length, 1);
  assert.equal(
    service.getAlternateContexts({
      actor: { role: 'registered_user' },
      matchId: 'match-1',
      participantId: 'participant-1',
      submissionId: 'submission-1'
    }).body.alternateContexts.length,
    2
  );
  assert.throws(
    () =>
      service.getHistoricalMetadata({
        actor: { role: 'registered_user' },
        matchId: 'missing-match',
        participantId: 'participant-1',
        submissionId: 'submission-1'
      }),
    /accepted connection metadata exists/u
  );

  const rejectedService = createConnectionMetadataService({
    clock: createClock(),
    connectionMetadataAccessService: {
      assertCanViewSubmissionMetadata() {
        return {
          submission: {
            outcome: 'rejected'
          }
        };
      }
    },
    connectionMetadataRepository: repository,
    validationEvidenceService: {
      getTeamDisplayName() {
        return null;
      }
    }
  });

  assert.throws(
    () =>
      rejectedService.getHistoricalMetadata({
        actor: { role: 'registered_user' },
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-1'
      }),
    /accepted connection metadata exists/u
  );
  assert.throws(
    () =>
      rejectedService.getAlternateContexts({
        actor: { role: 'registered_user' },
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'submission-1'
      }),
    /accepted connection metadata exists/u
  );

  const acceptedMissingRecordService = createConnectionMetadataService({
    clock: createClock(),
    connectionMetadataAccessService: {
      assertCanViewSubmissionMetadata() {
        return {
          submission: {
            outcome: 'accepted'
          }
        };
      }
    },
    connectionMetadataRepository: createConnectionMetadataRepository(),
    validationEvidenceService: {
      getTeamDisplayName() {
        return null;
      }
    }
  });

  assert.throws(
    () =>
      acceptedMissingRecordService.getAlternateContexts({
        actor: { role: 'registered_user' },
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'missing-submission'
      }),
    /accepted connection metadata exists/u
  );

  const missingTeamPayload = service.recordAcceptedConnectionMetadata({
    acceptedPlayerId: '8477935',
    evidenceReference: {
      gameType: 'playoff',
      seasonLabel: '2024-2025',
      teamDisplayName: '   ',
      teamId: '   '
    },
    matchId: 'match-1',
    qualifyingCandidates: [
      {
        supportingGameId: 'd',
        supportingGameType: 'playoff',
        supportingSeasonLabel: '2024-2025',
        supportingTeamId: '10'
      }
    ],
    submissionId: 'submission-2',
    turnId: 'turn-2',
    validatedAt: '2026-03-16T12:00:00.000Z'
  });

  assert.deepEqual(missingTeamPayload.primaryMetadata.missingFields, ['team']);
});
