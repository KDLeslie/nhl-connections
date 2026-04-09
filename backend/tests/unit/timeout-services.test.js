/* Purpose: Cover UC-10 timeout domain services, authz, timer resync orchestration, and idempotent resolution branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createTurnTimerService } from '../../src/services/turnTimerService.js';
import { createTurnAdvanceService } from '../../src/services/turnAdvanceService.js';
import { createMatchRuntimeService } from '../../src/services/validation/matchRuntimeService.js';
import { createTimeoutAuthz } from '../../src/middleware/timeoutAuthz.js';
import { createTimerResyncService } from '../../src/services/timer/timerResyncService.js';
import { createTimerService } from '../../src/services/timer/timerService.js';
import { createTimeoutEventMapper } from '../../src/services/timeout/timeoutEventMapper.js';
import { createTimeoutRealtimeService } from '../../src/services/timeout/timeoutRealtimeService.js';
import { createTimeoutResolutionService } from '../../src/services/timeout/timeoutResolutionService.js';
import {
  createTimeoutIdempotencyKey,
  createTimeoutResult
} from '../../src/services/timeout/timeoutTypes.js';

function createClock(startIso = '2026-03-24T00:00:00.000Z') {
  let timestamp = Date.parse(startIso);

  return {
    advanceByMilliseconds(milliseconds) {
      timestamp += milliseconds;
      return new Date(timestamp);
    },
    now() {
      return new Date(timestamp);
    }
  };
}

function createParticipants(count = 2) {
  return Array.from({ length: count }, (_unused, index) => ({
    accountId: `account-${index + 1}`,
    participantId: `participant-${index + 1}`,
    role: 'registered_user'
  }));
}

function createResolutionHarness({
  clock = createClock(),
  participants = createParticipants(2),
  turnId = 'turn-1'
} = {}) {
  const turnTimerService = createTurnTimerService({
    clock
  });
  const timerService = createTimerService({
    turnTimerService
  });
  const matchRuntimeService = createMatchRuntimeService({
    clock,
    turnAdvanceService: createTurnAdvanceService()
  });

  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-timeout-1',
    participants,
    turnId
  });

  const timeoutResolutionService = createTimeoutResolutionService({
    clock,
    matchRuntimeService,
    timerService
  });

  return {
    clock,
    matchRuntimeService,
    timerService,
    timeoutResolutionService,
    turnTimerService
  };
}

test('timeout type helpers validate required fields and build deterministic idempotency keys', () => {
  assert.throws(() => createTimeoutResult({}), /matchId must be a non-empty string/u);
  assert.throws(
    () =>
      createTimeoutResult({
        matchId: 'match-1',
        outcome: 'invalid',
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:00.000Z',
        winnerParticipantId: null
      }),
    /outcome must be one of eliminated or match_ended/u
  );
  assert.throws(
    () =>
      createTimeoutResult({
        matchId: 'match-1',
        outcome: 'eliminated',
        participantId: 'participant-1',
        reason: 'late',
        resolvedAt: '2026-03-24T00:00:00.000Z',
        winnerParticipantId: null
      }),
    /reason must be timeout/u
  );
  assert.throws(
    () =>
      createTimeoutResult({
        matchId: 'match-1',
        outcome: 'eliminated',
        participantId: 'participant-1',
        reason: 'timeout',
        resolvedAt: '2026-03-24T00:00:00.000Z',
        winnerParticipantId: '   '
      }),
    /winnerParticipantId must be a string or null/u
  );

  const result = createTimeoutResult({
    matchId: 'match-1',
    outcome: 'eliminated',
    participantId: 'participant-1',
    reason: 'timeout',
    resolvedAt: '2026-03-24T00:00:00.000Z',
    winnerParticipantId: null
  });

  assert.equal(result.matchId, 'match-1');
  assert.equal(result.winnerParticipantId, null);
  assert.equal(
    createTimeoutIdempotencyKey({
      expiresAt: '2026-03-24T00:00:05.000Z',
      matchId: 'match-1',
      turnId: 'turn-1'
    }),
    'match-1::turn-1::2026-03-24T00:00:05.000Z'
  );
});

test('timeout event mapper and realtime service emit timeout and timer-resync event payloads', () => {
  const mapper = createTimeoutEventMapper();
  const published = [];
  const realtime = createTimeoutRealtimeService({
    timeoutEventMapper: mapper,
    turnChannel: {
      publishTurnGuessEvent(event) {
        published.push(event);
        return event;
      }
    }
  });

  realtime.publishResolved({
    matchId: 'match-1',
    outcome: 'eliminated',
    participantId: 'participant-1',
    reason: 'timeout',
    resolvedAt: '2026-03-24T00:00:01.000Z',
    winnerParticipantId: null
  });
  realtime.publishTimerResync({
    activeParticipantId: 'participant-2',
    expiresAt: '2026-03-24T00:00:08.000Z',
    matchId: 'match-1',
    turnId: 'turn-2',
    version: 2
  });

  assert.equal(published[0].eventType, 'timeout.resolved');
  assert.equal(published[0].payload.reason, 'timeout');
  assert.equal(published[1].eventType, 'timer.resync');
  assert.equal(published[1].payload.activeParticipantId, 'participant-2');
  assert.equal(published[1].payload.turnId, 'turn-2');
});

test('timer service wrapper exposes authoritative expiry checks and timer snapshots', () => {
  const clock = createClock();
  const turnTimerService = createTurnTimerService({
    clock,
    defaultTurnDurationMilliseconds: 5_000
  });
  const timerService = createTimerService({
    turnTimerService
  });

  const timer = timerService.ensureTimer({
    matchId: 'match-1',
    turnId: 'turn-1'
  });

  assert.equal(Boolean(timerService.getTimer({ matchId: 'match-1', turnId: 'turn-1' })), true);
  assert.equal(
    timerService.isSubmissionBeforeExpiry({
      expiresAt: timer.expiresAt,
      serverTimestamp: timer.serverTimestamp
    }),
    true
  );

  clock.advanceByMilliseconds(6_000);
  assert.equal(
    timerService.isExpired({
      expiresAt: timer.expiresAt,
      serverTimestamp: clock.now().toISOString()
    }),
    true
  );
  assert.equal(timerService.listTimers().length, 1);
});

test('timeout resolution service enforces not-found and not-expired branches', () => {
  const harness = createResolutionHarness();

  assert.throws(
    () =>
      harness.timeoutResolutionService.resolveTimeout({
        matchId: 'missing-match',
        turnId: 'turn-1'
      }),
    /No active match exists/u
  );

  harness.timerService.setTimer({
    durationMilliseconds: 10_000,
    matchId: 'match-timeout-1',
    startedAt: harness.clock.now().toISOString(),
    turnId: 'turn-1'
  });
  assert.throws(
    () =>
      harness.timeoutResolutionService.resolveTimeout({
        matchId: 'match-timeout-1',
        turnId: 'turn-1'
      }),
    /has not expired yet/u
  );
});

test('timeout resolution service resolves elimination, deduplicates repeats, and enforces stale-turn conflicts', () => {
  const harness = createResolutionHarness({
    participants: createParticipants(3)
  });
  harness.timerService.setTimer({
    durationMilliseconds: 1_000,
    matchId: 'match-timeout-1',
    startedAt: harness.clock.now().toISOString(),
    turnId: 'turn-1'
  });
  harness.clock.advanceByMilliseconds(1_500);

  const first = harness.timeoutResolutionService.resolveTimeout({
    matchId: 'match-timeout-1',
    turnId: 'turn-1'
  });

  assert.equal(first.wasDuplicate, false);
  assert.equal(first.timeoutResult.outcome, 'eliminated');
  assert.equal(first.timeoutResult.participantId, 'participant-1');
  assert.equal(
    harness.matchRuntimeService.getMatch('match-timeout-1').eliminatedParticipantIds.includes('participant-1'),
    true
  );

  const duplicate = harness.timeoutResolutionService.resolveTimeout({
    matchId: 'match-timeout-1',
    turnId: 'turn-1'
  });
  assert.equal(duplicate.wasDuplicate, true);
  assert.deepEqual(duplicate.timeoutResult, first.timeoutResult);

  harness.timerService.setTimer({
    durationMilliseconds: 1_000,
    matchId: 'match-timeout-1',
    startedAt: harness.clock.now().toISOString(),
    turnId: 'turn-stale'
  });
  harness.clock.advanceByMilliseconds(1_200);
  assert.throws(
    () =>
      harness.timeoutResolutionService.resolveTimeout({
        matchId: 'match-timeout-1',
        turnId: 'turn-stale'
      }),
    /turn is no longer current/u
  );
});

test('timeout resolution service ends the match when one active participant remains', () => {
  const harness = createResolutionHarness({
    participants: createParticipants(2)
  });

  harness.timerService.setTimer({
    durationMilliseconds: 1_000,
    matchId: 'match-timeout-1',
    startedAt: harness.clock.now().toISOString(),
    turnId: 'turn-1'
  });
  harness.clock.advanceByMilliseconds(2_000);

  const resolution = harness.timeoutResolutionService.resolveTimeout({
    matchId: 'match-timeout-1',
    turnId: 'turn-1'
  });

  const updatedMatch = harness.matchRuntimeService.getMatch('match-timeout-1');
  assert.equal(resolution.timeoutResult.outcome, 'match_ended');
  assert.equal(resolution.timeoutResult.winnerParticipantId, 'participant-2');
  assert.equal(updatedMatch.status, 'completed');
  assert.equal(updatedMatch.winnerParticipantId, 'participant-2');
});

test('match runtime timeout loss supports null winner completion and paused fallback when no connected replacement exists', () => {
  const singleRuntime = createMatchRuntimeService({
    clock: createClock(),
    turnAdvanceService: createTurnAdvanceService()
  });
  singleRuntime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-single-participant',
    participants: createParticipants(1),
    turnId: 'turn-1'
  });

  const singleOutcome = singleRuntime.applyTimeoutLoss({
    matchId: 'match-timeout-single-participant',
    participantId: 'participant-1',
    turnId: 'turn-1'
  });
  const singleMatch = singleRuntime.getMatch('match-timeout-single-participant');
  assert.equal(singleOutcome.outcome, 'match_ended');
  assert.equal(singleOutcome.winnerParticipantId, null);
  assert.equal(singleMatch.winnerParticipantId, null);
  assert.equal(singleMatch.completedReason, 'timeout');

  const pausedRuntime = createMatchRuntimeService({
    clock: createClock(),
    turnAdvanceService: createTurnAdvanceService()
  });
  pausedRuntime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-paused-fallback',
    participants: createParticipants(3).map((participant) => ({
      ...participant,
      isConnected: false
    })),
    turnId: 'turn-1'
  });

  const pausedOutcome = pausedRuntime.applyTimeoutLoss({
    matchId: 'match-timeout-paused-fallback',
    participantId: 'participant-1',
    turnId: 'turn-1'
  });
  const pausedMatch = pausedRuntime.getMatch('match-timeout-paused-fallback');
  assert.equal(pausedOutcome.outcome, 'eliminated');
  assert.equal(pausedOutcome.paused, true);
  assert.equal(pausedMatch.activeTurnParticipantId, 'participant-1');
  assert.equal(pausedMatch.status, 'paused');
});

test('match runtime timeout loss rejects non-active and already-eliminated participants', () => {
  const runtime = createMatchRuntimeService({
    clock: createClock(),
    turnAdvanceService: createTurnAdvanceService()
  });

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-loss-conflicts',
    participants: createParticipants(2),
    turnId: 'turn-1'
  });

  assert.throws(
    () =>
      runtime.applyTimeoutLoss({
        matchId: 'match-timeout-loss-conflicts',
        participantId: 'participant-2',
        turnId: 'turn-1'
      }),
    (error) => error?.errorCode === 'turn_not_owned_by_participant'
  );

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    matchId: 'match-timeout-loss-spectator',
    participants: [
      ...createParticipants(2),
      {
        accountId: 'account-spectator-1',
        participantId: 'spectator-1',
        role: 'spectator'
      }
    ],
    turnId: 'turn-1'
  });

  assert.throws(
    () =>
      runtime.applyTimeoutLoss({
        matchId: 'match-timeout-loss-spectator',
        participantId: 'spectator-1',
        turnId: 'turn-1'
      }),
    (error) => error?.errorCode === 'match_submission_forbidden'
  );

  assert.throws(
    () =>
      runtime.applyTimeoutLoss({
        matchId: 'match-timeout-loss-conflicts',
        participantId: 'participant-1',
        turnId: 'turn-stale'
      }),
    (error) => error?.errorCode === 'stale_match_turn'
  );

  runtime.createMatch({
    activeTurnParticipantId: 'participant-1',
    currentPlayerId: '8478402',
    eliminatedParticipantIds: ['participant-1'],
    matchId: 'match-timeout-loss-eliminated',
    participants: createParticipants(2),
    turnId: 'turn-1'
  });

  assert.throws(
    () =>
      runtime.applyTimeoutLoss({
        matchId: 'match-timeout-loss-eliminated',
        participantId: 'participant-1',
        turnId: 'turn-1'
      }),
    (error) => error?.errorCode === 'participant_eliminated'
  );
});

test('timeout resolution service exposes deterministic lookup helpers and auto-creates missing timers', () => {
  const clock = createClock();
  const turnTimerService = createTurnTimerService({
    clock,
    defaultTurnDurationMilliseconds: 0
  });
  const timerService = createTimerService({
    turnTimerService
  });
  const matchRuntimeService = createMatchRuntimeService({
    clock,
    turnAdvanceService: createTurnAdvanceService()
  });
  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-timeout-lookup',
    participants: createParticipants(3),
    turnId: 'turn-1'
  });

  const timeoutResolutionService = createTimeoutResolutionService({
    clock,
    matchRuntimeService,
    timerService
  });

  assert.equal(timeoutResolutionService.getForMatch({ matchId: 'match-timeout-lookup' }), null);
  assert.equal(
    timeoutResolutionService.getForMatchTurn({
      matchId: 'match-timeout-lookup',
      turnId: 'turn-1'
    }),
    null
  );
  assert.equal(timeoutResolutionService.getByIdempotencyKey('missing-key'), null);
  assert.equal(
    timeoutResolutionService.createIdempotencyKey({
      expiresAt: '2026-03-24T00:00:00.000Z',
      matchId: 'match-timeout-lookup',
      turnId: 'turn-1'
    }),
    'match-timeout-lookup::turn-1::2026-03-24T00:00:00.000Z'
  );

  const resolution = timeoutResolutionService.resolveTimeout({
    matchId: 'match-timeout-lookup'
  });

  assert.equal(resolution.wasDuplicate, false);
  assert.equal(
    timeoutResolutionService.getByIdempotencyKey(resolution.idempotencyKey)?.participantId,
    'participant-1'
  );
  assert.equal(
    timeoutResolutionService.getForMatch({ matchId: 'match-timeout-lookup' })?.participantId,
    'participant-1'
  );
  assert.equal(
    timeoutResolutionService.getForMatchTurn({
      matchId: 'match-timeout-lookup',
      turnId: 'turn-1'
    })?.participantId,
    'participant-1'
  );
});

test('timeout resolution service clearForMatch removes latest and scoped records for only the requested match', () => {
  const clock = createClock('2026-03-24T00:00:00.000Z');
  const turnTimerService = createTurnTimerService({
    clock,
    defaultTurnDurationMilliseconds: 0
  });
  const timerService = createTimerService({
    turnTimerService
  });
  const matchRuntimeService = createMatchRuntimeService({
    clock,
    turnAdvanceService: createTurnAdvanceService()
  });
  const timeoutResolutionService = createTimeoutResolutionService({
    clock,
    matchRuntimeService,
    timerService
  });

  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-clear-target',
    participants: createParticipants(3),
    turnId: 'turn-1'
  });
  matchRuntimeService.createMatch({
    currentPlayerId: '8477934',
    matchId: 'match-clear-other',
    participants: createParticipants(2),
    turnId: 'turn-1'
  });

  const firstTargetResolution = timeoutResolutionService.resolveTimeout({
    matchId: 'match-clear-target',
    turnId: 'turn-1'
  });
  const updatedTargetMatch = matchRuntimeService.getMatch('match-clear-target');
  const secondTargetResolution = timeoutResolutionService.resolveTimeout({
    matchId: 'match-clear-target',
    turnId: updatedTargetMatch.turnId
  });
  const otherResolution = timeoutResolutionService.resolveTimeout({
    matchId: 'match-clear-other',
    turnId: 'turn-1'
  });

  const removedCount = timeoutResolutionService.clearForMatch({
    matchId: 'match-clear-target'
  });
  assert.equal(removedCount, 2);
  assert.equal(timeoutResolutionService.getForMatch({ matchId: 'match-clear-target' }), null);
  assert.equal(
    timeoutResolutionService.getByIdempotencyKey(firstTargetResolution.idempotencyKey),
    null
  );
  assert.equal(
    timeoutResolutionService.getByIdempotencyKey(secondTargetResolution.idempotencyKey),
    null
  );
  assert.notEqual(
    timeoutResolutionService.getByIdempotencyKey(otherResolution.idempotencyKey),
    null
  );
});

test('timer resync service returns null for unknown matches and emits incrementing resync snapshots', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({
    clock,
    turnAdvanceService: createTurnAdvanceService()
  });
  const turnTimerService = createTurnTimerService({
    clock
  });
  const timerService = createTimerService({
    turnTimerService
  });
  const published = [];
  const resyncService = createTimerResyncService({
    matchRuntimeService,
    timerService,
    timeoutRealtimeService: {
      publishTimerResync(payload) {
        published.push(payload);
      }
    },
    timeoutResolutionService: {
      getForMatchTurn() {
        return {
          matchId: 'match-resync-1',
          outcome: 'eliminated',
          participantId: 'participant-1',
          reason: 'timeout',
          resolvedAt: '2026-03-24T00:00:02.000Z',
          winnerParticipantId: null
        };
      }
    }
  });

  assert.equal(resyncService.createResyncSnapshot({ matchId: 'missing' }), null);

  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-resync-1',
    participants: createParticipants(2),
    turnId: 'turn-1'
  });

  const first = resyncService.createResyncSnapshot({
    matchId: 'match-resync-1'
  });
  const second = resyncService.createResyncSnapshot({
    matchId: 'match-resync-1'
  });

  assert.equal(first.version, 1);
  assert.equal(second.version, 2);
  assert.equal(first.timeoutResult.reason, 'timeout');
  assert.equal(published.length, 2);
  assert.equal(published[0].turnId, 'turn-1');
});

test('timer resync service works without an explicit realtime publisher dependency', () => {
  const clock = createClock();
  const matchRuntimeService = createMatchRuntimeService({
    clock,
    turnAdvanceService: createTurnAdvanceService()
  });
  const turnTimerService = createTurnTimerService({
    clock
  });
  const timerService = createTimerService({
    turnTimerService
  });
  const resyncService = createTimerResyncService({
    matchRuntimeService,
    timerService,
    timeoutResolutionService: {
      getForMatchTurn() {
        return null;
      }
    }
  });

  matchRuntimeService.createMatch({
    currentPlayerId: '8478402',
    matchId: 'match-resync-default-publisher',
    participants: createParticipants(2),
    turnId: 'turn-1'
  });

  const snapshot = resyncService.createResyncSnapshot({
    matchId: 'match-resync-default-publisher'
  });
  assert.equal(snapshot.matchId, 'match-resync-default-publisher');
  assert.equal(snapshot.version, 1);
});

test('timeout authz middleware supports participant visibility and resolution for any authorized match participant', async () => {
  const authenticatedSessionModel = {
    findById(sessionId) {
      if (sessionId !== 'session-1') {
        return null;
      }

      return {
        accountId: 'account-1',
        role: 'registered_user',
        status: 'active'
      };
    }
  };
  const guestSessionModel = {
    findById(guestSessionId) {
      if (guestSessionId === 'guest-active') {
        return {
          role: 'guest_user',
          status: 'active'
        };
      }

      if (guestSessionId === 'guest-inactive') {
        return {
          role: 'guest_user',
          status: 'suspended'
        };
      }

      return null;
    }
  };

  const authz = createTimeoutAuthz({
    authenticatedSessionModel,
    guestSessionModel,
    matchRuntimeService: {
      authorizeParticipantActor() {
        return null;
      },
      getMatch(matchId) {
        if (matchId === 'match-1') {
          return {
            activeTurnParticipantId: 'participant-1'
          };
        }

        return null;
      }
    }
  });

  const visibilityRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-1'
    }
  };

  let visibilityError = null;
  await authz.requireVisibility()(visibilityRequest, {}, (error) => {
    visibilityError = error ?? null;
  });

  assert.equal(visibilityError, null);
  assert.equal(visibilityRequest.timeoutParticipant.participantId, 'participant-1');

  const adminRequest = {
    headers: {
      'x-player-role': 'admin'
    },
    params: {
      matchId: 'match-1'
    }
  };

  let adminError = null;
  await authz.requireResolutionPermission()(adminRequest, {}, (error) => {
    adminError = error ?? null;
  });
  assert.equal(adminError, null);
  assert.equal(adminRequest.timeoutActor.role, 'admin');

  const adminVisibilityRequest = {
    headers: {
      'x-player-role': 'admin'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let adminVisibilityError = null;
  await authz.requireVisibility()(adminVisibilityRequest, {}, (error) => {
    adminVisibilityError = error ?? null;
  });
  assert.equal(adminVisibilityError, null);
  assert.equal(adminVisibilityRequest.timeoutActor.role, 'admin');

  const nonActiveRequest = {
    headers: {
      'x-match-participant-id': 'participant-2',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-1'
    }
  };

  let nonActiveError = null;
  await authz.requireResolutionPermission()(nonActiveRequest, {}, (error) => {
    nonActiveError = error ?? null;
  });

  assert.equal(nonActiveError, null);
  assert.equal(nonActiveRequest.timeoutParticipant.participantId, 'participant-2');

  const missingSessionRequest = {
    headers: {
      'x-match-participant-id': 'participant-1'
    },
    params: {
      matchId: 'match-1'
    }
  };

  let missingSessionError = null;
  await authz.requireVisibility()(missingSessionRequest, {}, (error) => {
    missingSessionError = error ?? null;
  });

  assert.equal(missingSessionError?.errorCode, 'match_session_invalid');

  const invalidRegisteredSessionRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'missing-session'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let invalidRegisteredSessionError = null;
  await authz.requireVisibility()(invalidRegisteredSessionRequest, {}, (error) => {
    invalidRegisteredSessionError = error ?? null;
  });
  assert.equal(invalidRegisteredSessionError?.errorCode, 'match_session_invalid');

  const missingParticipantRequest = {
    headers: {
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let missingParticipantError = null;
  await authz.requireVisibility()(missingParticipantRequest, {}, (error) => {
    missingParticipantError = error ?? null;
  });
  assert.equal(missingParticipantError?.errorCode, 'match_submission_forbidden');

  const guestInvalidRequest = {
    headers: {
      'x-guest-session-id': 'guest-missing',
      'x-match-participant-id': 'participant-1',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let guestInvalidError = null;
  await authz.requireVisibility()(guestInvalidRequest, {}, (error) => {
    guestInvalidError = error ?? null;
  });
  assert.equal(guestInvalidError?.errorCode, 'match_session_invalid');

  const guestRoleWithoutSessionRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let guestRoleWithoutSessionError = null;
  await authz.requireVisibility()(guestRoleWithoutSessionRequest, {}, (error) => {
    guestRoleWithoutSessionError = error ?? null;
  });
  assert.equal(guestRoleWithoutSessionError?.errorCode, 'match_session_invalid');

  const guestInactiveRequest = {
    headers: {
      'x-guest-session-id': 'guest-inactive',
      'x-match-participant-id': 'participant-1',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let guestInactiveError = null;
  await authz.requireVisibility()(guestInactiveRequest, {}, (error) => {
    guestInactiveError = error ?? null;
  });
  assert.equal(guestInactiveError?.errorCode, 'match_session_invalid');

  const guestVisibilityRequest = {
    headers: {
      'x-guest-session-id': 'guest-active',
      'x-match-participant-id': 'participant-1',
      'x-player-role': 'guest_user'
    },
    params: {
      matchId: 'match-1'
    }
  };
  let guestVisibilityError = null;
  await authz.requireVisibility()(guestVisibilityRequest, {}, (error) => {
    guestVisibilityError = error ?? null;
  });
  assert.equal(guestVisibilityError, null);
  assert.equal(guestVisibilityRequest.timeoutActor.role, 'guest_user');

  const missingMatchRequest = {
    headers: {
      'x-match-participant-id': 'participant-1',
      'x-session-id': 'session-1'
    },
    params: {
      matchId: 'missing-match'
    }
  };
  let missingMatchError = null;
  await authz.requireResolutionPermission()(missingMatchRequest, {}, (error) => {
    missingMatchError = error ?? null;
  });
  assert.equal(missingMatchError?.errorCode, 'match_not_found');
});
