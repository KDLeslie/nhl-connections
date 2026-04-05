/* Purpose: Cover UC-45 service branches for duplicate-prevention policies. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createConflictPrecedencePolicy } from '../../src/services/conflictPrecedencePolicy.js';
import { createConflictResolutionStore } from '../../src/services/conflictResolutionStore.js';
import { createDependencyPolicyService } from '../../src/services/dependencyPolicyService.js';
import { createMatchProgressSnapshotService } from '../../src/services/matchProgressSnapshotService.js';
import { createSubmissionLatencyMetricsService } from '../../src/services/submissionLatencyMetricsService.js';
import { createSubmissionValidationService } from '../../src/services/submissionValidationService.js';
import { createUnavailableGuidanceService } from '../../src/services/unavailableGuidanceService.js';
import { createUsedPlayerReservationStore } from '../../src/services/usedPlayerReservationStore.js';
import { createCanonicalPlayerResolver } from '../../src/validation/canonicalPlayerResolver.js';
import { createSubmissionFeedbackPublisher } from '../../src/realtime/submissionFeedbackPublisher.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';

function createClock(iso = '2026-03-27T18:00:00.000Z') {
  return {
    now: () => new Date(iso)
  };
}

test('conflict precedence compares timestamps then submission ids', () => {
  const policy = createConflictPrecedencePolicy();

  assert.equal(
    policy.compare(
      { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'b' },
      { serverAcceptedAt: '2026-03-27T18:00:01.000Z', submissionId: 'a' }
    ) < 0,
    true
  );

  const result = policy.selectWinner(
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'b' },
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'a' }
  );
  assert.equal(result.tieBreakApplied, true);
  assert.equal(result.winner.submissionId, 'a');

  assert.equal(
    policy.compare(
      { serverAcceptedAt: 'invalid', submissionId: 'a' },
      { serverAcceptedAt: 'invalid', submissionId: 'b' }
    ) < 0,
    true
  );
});

test('conflict resolution store records and lists conflicts', () => {
  const store = createConflictResolutionStore();
  const record = store.record({
    canonicalPlayerId: 'player-1',
    contendingSubmissionIds: ['a', 'b'],
    matchId: 'match-1',
    resolvedAt: '2026-03-27T18:00:00.000Z',
    tieBreakApplied: false,
    winner: {
      submissionId: 'a',
      serverAcceptedAt: '2026-03-27T18:00:00.000Z'
    }
  });

  assert.equal(store.getByConflictId(record.conflictId)?.winningSubmissionId, 'a');
  assert.equal(store.listByMatch('match-1').length, 1);
});

test('used player reservation store tracks pending, confirmed, and duplicate reservations', () => {
  const clock = createClock();
  const store = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });

  store.seedFromChain({
    matchId: 'match-1',
    chainPlayerIds: ['player-seeded', '', 'player-seeded']
  });
  assert.equal(
    store.listReservations('match-1').some((entry) => entry.canonicalPlayerId === 'player-seeded'),
    true
  );

  const pending = store.beginReservation({
    canonicalPlayerId: 'player-1',
    matchId: 'match-1',
    participantId: 'participant-1',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-1'
  });
  assert.equal(pending.status, 'pending');
  assert.equal(store.confirmReservation({ submissionId: 'submission-1' }).status, 'confirmed');

  const pendingRelease = store.beginReservation({
    canonicalPlayerId: 'player-2',
    matchId: 'match-1',
    participantId: 'participant-1',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-2'
  });
  assert.equal(pendingRelease.status, 'pending');
  assert.equal(store.releaseReservation({ submissionId: 'submission-2' }), true);

  const duplicate = store.beginReservation({
    canonicalPlayerId: 'player-1',
    matchId: 'match-1',
    participantId: 'participant-2',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-3'
  });
  assert.equal(duplicate.status, 'duplicate');

  assert.equal(store.releaseReservation({ submissionId: 'missing' }), false);
});

test('used player reservation store handles invalid and unavailable scenarios', () => {
  const clock = createClock();
  const store = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore(),
    testControls: { usedPlayerRecordUnavailableRemaining: 1 }
  });

  assert.equal(store.isAvailable(), false);
  const unavailable = store.beginReservation({
    canonicalPlayerId: 'player-2',
    matchId: 'match-2',
    participantId: 'participant-2',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-2'
  });
  assert.equal(unavailable.status, 'unavailable');

  const invalid = store.beginReservation({
    canonicalPlayerId: '',
    matchId: 'match-2',
    participantId: 'participant-2',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-3'
  });
  assert.equal(invalid.status, 'invalid');
});

test('dependency policy evaluator reports fallback decisions', () => {
  const clock = createClock();
  const dependencyPolicy = createDependencyPolicyService({
    clock,
    canonicalPlayerResolver: {
      consumeUnavailability() {
        return true;
      },
      isAvailable: () => false
    },
    usedPlayerReservationStore: {
      consumeUnavailability() {
        return true;
      },
      isAvailable: () => true
    }
  });

  const evaluation = dependencyPolicy.evaluate({
    submissionId: 'submission-1'
  });

  assert.equal(evaluation.fallbackApplied, true);
  assert.equal(evaluation.canonicalIdentityDependencyStatus, 'unavailable');
  assert.equal(dependencyPolicy.getEvaluation({ submissionId: 'submission-1' }).submissionId, 'submission-1');
});

test('dependency policy evaluator reports available dependencies', () => {
  const dependencyPolicy = createDependencyPolicyService({
    clock: createClock(),
    canonicalPlayerResolver: {
      consumeUnavailability() {},
      isAvailable: () => true
    },
    usedPlayerReservationStore: {
      consumeUnavailability() {},
      isAvailable: () => true
    }
  });

  const evaluation = dependencyPolicy.evaluate({
    submissionId: 'submission-2'
  });

  assert.equal(evaluation.fallbackApplied, false);
  assert.equal(evaluation.usedPlayerRecordDependencyStatus, 'available');
});

test('canonical player resolver returns null display name without lookup helper', () => {
  const resolver = createCanonicalPlayerResolver({
    playerIdentityResolutionService: {},
    testControls: {}
  });

  assert.equal(resolver.getDisplayName('8477934'), null);
});

test('submission latency metrics summarize percentiles', () => {
  const metrics = createSubmissionLatencyMetricsService();
  const empty = metrics.summarizeDuplicateLatency({ percentile: 95 });
  assert.equal(empty.percentileValue, null);

  metrics.recordDuplicateLatency({
    receivedAt: '2026-03-27T18:00:00.000Z',
    resolvedAt: '2026-03-27T18:00:00.050Z',
    submissionId: 'submission-1'
  });
  const summary = metrics.summarizeDuplicateLatency({ percentile: 95 });
  assert.equal(summary.count, 1);
  assert.equal(summary.percentileValue, 50);
});

test('unavailable guidance service builds structured guidance', () => {
  const guidance = createUnavailableGuidanceService().buildGuidance();
  assert.equal(guidance.reasonCode, 'duplicate_check_temporarily_unavailable');
  assert.equal(guidance.retryMode, 'manual_retry_allowed');
  assert.match(guidance.guidanceMessage, /temporarily unavailable/i);
});

test('match progress snapshot service compares snapshots', () => {
  const snapshotService = createMatchProgressSnapshotService();
  const before = snapshotService.capture({
    chainPlayerIds: ['a'],
    currentPlayerId: 'a',
    matchId: 'match-1',
    turnId: 'turn-1'
  }, '2026-03-27T18:00:00.000Z');
  const after = snapshotService.capture({
    chainPlayerIds: ['a'],
    currentPlayerId: 'a',
    matchId: 'match-1',
    turnId: 'turn-1'
  }, '2026-03-27T18:00:01.000Z');

  assert.equal(snapshotService.isUnchanged(before, after), true);
  assert.equal(snapshotService.isUnchanged(before, null), false);
});

test('canonical player resolver resolves selected ids and honors unavailability', () => {
  const resolver = createCanonicalPlayerResolver({
    playerIdentityResolutionService: {
      getCanonicalPlayerDisplayName: () => 'Name',
      resolveSelectedCanonicalPlayer: () => ({
        canonicalPlayerId: 'player-1',
        resolutionStatus: 'resolved'
      }),
      resolvePlayerIdentity: () => ({
        canonicalPlayerId: 'player-2',
        resolutionStatus: 'resolved'
      })
    },
    testControls: {
      canonicalIdentityUnavailableRemaining: 1
    }
  });

  assert.equal(resolver.isAvailable(), false);
  const unavailable = resolver.resolve({
    currentPlayerId: 'current',
    occurredAt: '2026-03-27T18:00:00.000Z',
    submittedCanonicalPlayerId: 'player-1',
    submittedPlayerText: 'Player'
  });
  assert.equal(unavailable.resolutionStatus, 'unavailable');
  const resolved = resolver.resolve({
    currentPlayerId: 'current',
    occurredAt: '2026-03-27T18:00:00.000Z',
    submittedCanonicalPlayerId: 'player-1',
    submittedPlayerText: 'Player'
  });
  assert.equal(resolved.canonicalPlayerId, 'player-1');

  const resolvedByText = resolver.resolve({
    currentPlayerId: 'current',
    occurredAt: '2026-03-27T18:00:00.000Z',
    submittedPlayerText: 'Player'
  });
  assert.equal(resolvedByText.canonicalPlayerId, 'player-2');
});

test('submission validation service covers fallback, duplicate, acceptance, and cancel branches', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    matchId: 'match-1',
    currentPlayerId: '8478402',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  const submissionFeedbackPublisher = createSubmissionFeedbackPublisher();
  const usedPlayerReservationStore = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });

  const dependencyPolicyService = createDependencyPolicyService({
    clock,
    canonicalPlayerResolver: {
      consumeUnavailability() {},
      isAvailable: () => true
    },
    usedPlayerReservationStore
  });

  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      getDisplayName: () => 'Leon Draisaitl',
      resolve: () => ({
        canonicalPlayerId: '8477934',
        resolutionStatus: 'resolved'
      })
    },
    connectionValidationService: {
      submitConnection: () => ({
        body: {
          canonicalPlayerId: '8477934',
          stateChanged: true,
          submissionId: 'accepted',
          turnAdvanced: true,
          validationStatus: 'accepted'
        },
        status: 202
      })
    },
    dependencyPolicyService,
    matchRuntimeService,
    submissionFeedbackPublisher,
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore
  });

  const accepted = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'accepted',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(accepted.status, 202);

  const duplicate = service.submitSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'duplicate',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-2'
  });
  assert.equal(duplicate.status, 409);

  matchRuntimeService.registerSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    receivedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'cancel-me',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-2'
  });
  const canceled = service.cancelSubmission({
    matchId: 'match-1',
    participantId: 'participant-1',
    submissionId: 'cancel-me'
  });
  assert.equal(canceled.body.validationStatus, 'canceled');

  assert.throws(
    () =>
      service.cancelSubmission({
        matchId: 'match-1',
        participantId: 'participant-1',
        submissionId: 'missing'
      }),
    (error) => error?.errorCode === 'submission_not_found'
  );
});

test('submission validation service handles unavailable dependencies and releases reservations on rejection', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    matchId: 'match-2',
    currentPlayerId: '8478402',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  const usedPlayerReservationStore = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });

  const fallbackService = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      resolve: () => ({ canonicalPlayerId: '8477934', resolutionStatus: 'resolved' })
    },
    connectionValidationService: {
      submitConnection: () => ({
        body: { submissionId: 'ignored' },
        status: 202
      })
    },
    dependencyPolicyService: {
      evaluate: () => ({
        fallbackApplied: true
      })
    },
    matchRuntimeService,
    submissionFeedbackPublisher: createSubmissionFeedbackPublisher(),
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore
  });

  const unavailable = fallbackService.submitSubmission({
    matchId: 'match-2',
    participantId: 'participant-1',
    submissionId: 'fallback',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(unavailable.status, 503);

  const rejectingService = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      getDisplayName: () => 'Leon Draisaitl',
      resolve: () => ({ canonicalPlayerId: '8477934', resolutionStatus: 'resolved' })
    },
    connectionValidationService: {
      submitConnection: () => ({
        body: {
          stateChanged: false,
          submissionId: 'rejected',
          turnAdvanced: false,
          validationStatus: 'rejected'
        },
        status: 409
      })
    },
    dependencyPolicyService: createDependencyPolicyService({
      clock,
      canonicalPlayerResolver: { isAvailable: () => true },
      usedPlayerReservationStore
    }),
    matchRuntimeService,
    submissionFeedbackPublisher: createSubmissionFeedbackPublisher(),
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore
  });

  const rejected = rejectingService.submitSubmission({
    matchId: 'match-2',
    participantId: 'participant-1',
    submissionId: 'rejected',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(rejected.status, 409);
});

test('submission validation service returns unavailable when canonical resolution is unavailable', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    matchId: 'match-4',
    currentPlayerId: '8478402',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      resolve: () => ({
        resolutionStatus: 'unavailable'
      })
    },
    connectionValidationService: {
      submitConnection: () => ({ body: {}, status: 202 })
    },
    dependencyPolicyService: createDependencyPolicyService({
      clock,
      canonicalPlayerResolver: { isAvailable: () => true },
      usedPlayerReservationStore: {
        isAvailable: () => true,
        consumeUnavailability() {}
      }
    }),
    matchRuntimeService,
    submissionFeedbackPublisher: createSubmissionFeedbackPublisher(),
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore: createUsedPlayerReservationStore({
      clock,
      conflictPrecedencePolicy: createConflictPrecedencePolicy(),
      conflictResolutionStore: createConflictResolutionStore()
    })
  });

  const response = service.submitSubmission({
    matchId: 'match-4',
    participantId: 'participant-1',
    submissionId: 'unavailable',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(response.status, 503);
});

test('submission validation service handles reservation-store unavailability', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    matchId: 'match-5',
    currentPlayerId: '8478402',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  const usedPlayerReservationStore = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore(),
    testControls: { usedPlayerRecordUnavailableRemaining: 1 }
  });

  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      getDisplayName: () => 'Leon Draisaitl',
      resolve: () => ({ canonicalPlayerId: '8477934', resolutionStatus: 'resolved' })
    },
    connectionValidationService: {
      submitConnection: () => ({ body: {}, status: 202 })
    },
    dependencyPolicyService: {
      evaluate: () => ({
        fallbackApplied: false
      })
    },
    matchRuntimeService,
    submissionFeedbackPublisher: createSubmissionFeedbackPublisher(),
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore
  });

  const response = service.submitSubmission({
    matchId: 'match-5',
    participantId: 'participant-1',
    submissionId: 'reservation-unavailable',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(response.status, 503);
});

test('submission validation cancel errors cover forbidden and non-cancelable branches', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    matchId: 'match-3',
    currentPlayerId: '8478402',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: { resolve: () => ({ canonicalPlayerId: '8477934' }) },
    connectionValidationService: { submitConnection: () => ({ body: {}, status: 202 }) },
    dependencyPolicyService: createDependencyPolicyService({
      clock,
      canonicalPlayerResolver: { isAvailable: () => true },
      usedPlayerReservationStore: {
        isAvailable: () => true,
        consumeUnavailability() {}
      }
    }),
    matchRuntimeService,
    submissionFeedbackPublisher: createSubmissionFeedbackPublisher(),
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore: createUsedPlayerReservationStore({
      clock,
      conflictPrecedencePolicy: createConflictPrecedencePolicy(),
      conflictResolutionStore: createConflictResolutionStore()
    })
  });

  matchRuntimeService.registerSubmission({
    matchId: 'match-3',
    participantId: 'participant-1',
    receivedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submitted',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  matchRuntimeService.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-3',
    outcome: 'accepted',
    response: { body: {}, status: 202 },
    submissionId: 'submitted'
  });

  assert.throws(
    () =>
      service.cancelSubmission({
        matchId: 'match-3',
        participantId: 'other',
        submissionId: 'submitted'
      }),
    (error) => error?.errorCode === 'match_submission_forbidden'
  );

  assert.throws(
    () =>
      service.cancelSubmission({
        matchId: 'match-3',
        participantId: 'participant-1',
        submissionId: 'submitted'
      }),
    (error) => error?.errorCode === 'submission_not_cancelable'
  );
});

test('submission feedback publisher records events and clears state', () => {
  const publisher = createSubmissionFeedbackPublisher();
  let observed = null;
  const unsubscribe = publisher.subscribe('match-1', (payload) => {
    observed = payload;
  });

  const event = publisher.publish({
    matchId: 'match-1',
    payload: {
      submissionId: 'submission-1',
      validationStatus: 'accepted'
    }
  });

  assert.equal(event.submissionId, 'submission-1');
  assert.equal(observed.submissionId, 'submission-1');
  assert.equal(publisher.listPublishedEvents('match-1').length, 1);
  unsubscribe();
  publisher.clear();
  assert.equal(publisher.listPublishedEvents('match-1').length, 0);
});
