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

  const rightWinner = policy.selectWinner(
    { serverAcceptedAt: '2026-03-27T18:00:01.000Z', submissionId: 'z' },
    { serverAcceptedAt: '2026-03-27T18:00:00.000Z', submissionId: 'a' }
  );
  assert.equal(rightWinner.winner.submissionId, 'a');
  assert.equal(rightWinner.tieBreakApplied, false);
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
  assert.equal(store.getByConflictId('missing'), null);
  assert.deepEqual(store.listByMatch('missing'), []);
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
    testControls: { usedPlayerRecordUnavailableRemaining: 2 }
  });

  assert.equal(store.isAvailable(), false);
  assert.equal(store.consumeUnavailability(), true);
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
  assert.equal(store.getReservation({ matchId: 'match-2', canonicalPlayerId: '   ' }), null);
  assert.equal(store.confirmReservation({ submissionId: 'missing' }), null);
});

test('used player reservation store returns null when confirmation sees a mismatched reservation', () => {
  const clock = createClock();
  const store = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });

  store.beginReservation({
    canonicalPlayerId: 'player-confirm-mismatch',
    matchId: 'match-confirm-mismatch',
    participantId: 'participant-1',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-confirm-mismatch'
  });

  const originalGet = Map.prototype.get;
  Map.prototype.get = function patchedGet(key) {
    if (key === 'submission-confirm-mismatch') {
      return {
        canonicalPlayerId: 'player-confirm-mismatch',
        matchId: 'match-confirm-mismatch'
      };
    }

    if (key === 'player-confirm-mismatch') {
      return {
        reservedBySubmissionId: 'different-submission'
      };
    }

    return originalGet.call(this, key);
  };

  try {
    assert.equal(
      store.confirmReservation({ submissionId: 'submission-confirm-mismatch' }),
      null
    );
  } finally {
    Map.prototype.get = originalGet;
  }
});

test('used player reservation store preserves confirmed reservations when released later', () => {
  const clock = createClock();
  const store = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });

  store.beginReservation({
    canonicalPlayerId: 'player-9',
    matchId: 'match-9',
    participantId: 'participant-9',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-9'
  });
  store.confirmReservation({ submissionId: 'submission-9' });

  assert.equal(store.releaseReservation({ submissionId: 'submission-9' }), false);
  assert.equal(
    store.getReservation({ matchId: 'match-9', canonicalPlayerId: 'player-9' })?.status,
    'confirmed'
  );
  assert.deepEqual(store.listReservations('match-empty'), []);
});

test('used player reservation store clears match reservations and removes related pending entries', () => {
  const clock = createClock();
  const store = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });

  assert.equal(store.clearMatchReservations({ matchId: null }), 0);
  assert.equal(store.clearMatchReservations({ matchId: '   ' }), 0);

  store.beginReservation({
    canonicalPlayerId: 'player-clear-1',
    matchId: 'match-clear',
    participantId: 'participant-clear',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-clear-1'
  });
  store.beginReservation({
    canonicalPlayerId: 'player-clear-2',
    matchId: 'match-clear',
    participantId: 'participant-clear',
    serverAcceptedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'submission-clear-2'
  });

  assert.equal(store.clearMatchReservations({ matchId: 'match-clear' }), 2);
  assert.equal(store.releaseReservation({ submissionId: 'submission-clear-1' }), false);
  assert.equal(store.releaseReservation({ submissionId: 'submission-clear-2' }), false);
  assert.deepEqual(store.listReservations('match-clear'), []);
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

test('dependency policy evaluator handles only-used-player unavailability and missing records', () => {
  let consumed = 0;
  const dependencyPolicy = createDependencyPolicyService({
    clock: createClock(),
    canonicalPlayerResolver: {
      isAvailable: () => true
    },
    usedPlayerReservationStore: {
      consumeUnavailability() {
        consumed += 1;
      },
      isAvailable: () => false
    }
  });

  const evaluation = dependencyPolicy.evaluate({
    submissionId: 'submission-3'
  });

  assert.equal(evaluation.fallbackApplied, true);
  assert.equal(evaluation.canonicalIdentityDependencyStatus, 'available');
  assert.equal(evaluation.usedPlayerRecordDependencyStatus, 'unavailable');
  assert.equal(consumed, 1);
  assert.equal(dependencyPolicy.getEvaluation({ submissionId: 'missing' }), null);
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
  assert.deepEqual(metrics.listDuplicateLatencies(), [
    {
      elapsedMs: 50,
      receivedAt: '2026-03-27T18:00:00.000Z',
      resolvedAt: '2026-03-27T18:00:00.050Z',
      submissionId: 'submission-1'
    }
  ]);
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
  assert.equal(
    snapshotService.isUnchanged(
      before,
      snapshotService.capture({
        chainPlayerIds: ['a', 'b'],
        currentPlayerId: 'a',
        matchId: 'match-1',
        scoreStateHash: 'score',
        turnId: 'turn-1'
      }, '2026-03-27T18:00:02.000Z')
    ),
    false
  );
  assert.deepEqual(snapshotService.clone(before), before);
});

test('match progress snapshot service applies default fields and clones null snapshots', () => {
  const snapshotService = createMatchProgressSnapshotService();
  const snapshot = snapshotService.capture(
    {
      chainPlayerIds: null,
      matchId: 'match-defaults'
    },
    '2026-03-27T18:00:03.000Z'
  );

  assert.deepEqual(snapshot, {
    capturedAt: '2026-03-27T18:00:03.000Z',
    chainStateHash: '',
    currentPlayerContext: null,
    matchId: 'match-defaults',
    scoreStateHash: null,
    turnId: null
  });
  assert.equal(snapshotService.clone(null), null);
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

test('submission validation service replays accepted responses and preserves accepted timestamps', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    matchId: 'match-replay',
    currentPlayerId: '8478402',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  matchRuntimeService.registerSubmission({
    matchId: 'match-replay',
    participantId: 'participant-1',
    receivedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'accepted-replay',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  matchRuntimeService.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-replay',
    outcome: 'accepted',
    response: {
      status: 202,
      body: {
        validationStatus: 'accepted'
      }
    },
    submissionId: 'accepted-replay'
  });

  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: { resolve: () => ({ resolutionStatus: 'resolved' }) },
    connectionValidationService: { submitConnection: () => ({ body: {}, status: 202 }) },
    dependencyPolicyService: { evaluate: () => ({ fallbackApplied: false }) },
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

  const replayed = service.submitSubmission({
    matchId: 'match-replay',
    participantId: 'participant-1',
    submissionId: 'accepted-replay',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });

  assert.equal(replayed.status, 202);
  assert.equal(replayed.body.serverAcceptedAt, '2026-03-27T18:00:00.000Z');
});

test('submission validation service replays stored responses unchanged and releases reservations on thrown validation errors', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({ clock });
  matchRuntimeService.createMatch({
    chainPlayerIds: ['8478402'],
    currentPlayerId: '8478402',
    matchId: 'match-error-paths',
    participants: [{ participantId: 'participant-1', role: 'registered_user' }],
    turnId: 'turn-1'
  });

  matchRuntimeService.registerSubmission({
    matchId: 'match-error-paths',
    participantId: 'participant-1',
    receivedAt: '2026-03-27T18:00:00.000Z',
    submissionId: 'rejected-replay',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  matchRuntimeService.finalizeSubmission({
    eventPayload: null,
    matchId: 'match-error-paths',
    outcome: 'rejected',
    response: {
      status: 409,
      body: {
        serverAcceptedAt: '2026-03-27T18:00:01.000Z',
        validationStatus: 'rejected'
      }
    },
    submissionId: 'rejected-replay'
  });

  const usedPlayerReservationStore = createUsedPlayerReservationStore({
    clock,
    conflictPrecedencePolicy: createConflictPrecedencePolicy(),
    conflictResolutionStore: createConflictResolutionStore()
  });
  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      getDisplayName: () => 'Leon Draisaitl',
      resolve: () => ({ canonicalPlayerId: '8477934', resolutionStatus: 'resolved' })
    },
    connectionValidationService: {
      submitConnection() {
        throw new Error('validation exploded');
      }
    },
    dependencyPolicyService: {
      evaluate: () => ({ fallbackApplied: false })
    },
    matchRuntimeService,
    submissionFeedbackPublisher: createSubmissionFeedbackPublisher(),
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore
  });

  const replayed = service.submitSubmission({
    matchId: 'match-error-paths',
    participantId: 'participant-1',
    submissionId: 'rejected-replay',
    submittedPlayerText: 'Leon Draisaitl',
    turnId: 'turn-1'
  });
  assert.equal(replayed.body.serverAcceptedAt, '2026-03-27T18:00:01.000Z');

  assert.throws(
    () =>
      service.submitSubmission({
        matchId: 'match-error-paths',
        participantId: 'participant-1',
        submissionId: 'throws-and-releases',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-1'
      }),
    /validation exploded/
  );
  assert.equal(
    usedPlayerReservationStore.getReservation({
      matchId: 'match-error-paths',
      canonicalPlayerId: '8477934'
    }),
    null
  );
});

test('submission validation service uses fallback match values for resolver, seed, and duplicate messaging', () => {
  const clock = createClock();
  const captured = [];
  const feedback = [];
  const service = createSubmissionValidationService({
    clock,
    canonicalPlayerResolver: {
      getDisplayName: () => null,
      resolve(input) {
        captured.push({ kind: 'resolve', input });
        return {
          canonicalPlayerId: '8477934',
          resolutionStatus: 'resolved'
        };
      }
    },
    connectionValidationService: {
      submitConnection() {
        return {
          body: {
            stateChanged: true,
            submissionId: 'submission-fallbacks',
            turnAdvanced: true,
            validationStatus: 'accepted'
          },
          status: 202
        };
      }
    },
    dependencyPolicyService: {
      evaluate: () => ({ fallbackApplied: false })
    },
    matchRuntimeService: {
      finalizeSubmission() {},
      getMatch() {
        return {};
      },
      getSubmission() {
        return null;
      },
      registerSubmission() {}
    },
    submissionFeedbackPublisher: {
      publish(payload) {
        feedback.push(payload);
      }
    },
    submissionLatencyMetricsService: createSubmissionLatencyMetricsService(),
    turnChannel: {
      publishValidationResult(payload) {
        captured.push({ kind: 'event', payload });
      }
    },
    unavailableGuidanceService: createUnavailableGuidanceService(),
    usedPlayerReservationStore: {
      beginReservation() {
        return {
          conflict: {
            tieBreakApplied: false,
            wonBySubmissionId: 'existing-submission'
          },
          reservation: null,
          status: 'duplicate'
        };
      },
      seedFromChain(payload) {
        captured.push({ kind: 'seed', payload });
      }
    }
  });

  const duplicate = service.submitSubmission({
    matchId: 'match-fallbacks',
    participantId: 'participant-1',
    submissionId: 'submission-fallbacks',
    submittedPlayerText: 'Fallback Player',
    turnId: 'turn-1'
  });

  assert.equal(duplicate.status, 409);
  assert.equal(
    duplicate.body.errors[0].message,
    'Duplicate submission: Fallback Player has already been used in this match. Choose a different player.'
  );
  assert.equal(duplicate.body.errors[0].priorChainEntryId, undefined);
  assert.equal(duplicate.body.errors[0].priorOrderIndex, undefined);
  assert.deepEqual(captured[0], {
    input: {
      currentPlayerId: '',
      occurredAt: '2026-03-27T18:00:00.000Z',
      submittedCanonicalPlayerId: undefined,
      submittedPlayerText: 'Fallback Player'
    },
    kind: 'resolve'
  });
  assert.deepEqual(captured[1], {
    kind: 'seed',
    payload: {
      chainPlayerIds: [],
      matchId: 'match-fallbacks'
    }
  });
  assert.equal(feedback.length, 1);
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
