/* Purpose: Close direct unit coverage gaps across UC-40 realtime helper services and core runtime branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import {
  createMatchOperationalSignal,
  MATCH_OPERATIONAL_SIGNAL_TYPE
} from '../../src/models/realtime/matchOperationalSignal.js';
import {
  createParticipantConnectionState,
  PARTICIPANT_CONNECTION_STATE
} from '../../src/models/realtime/participantConnectionState.js';
import { ROLES } from '../../src/security/roles.js';
import { createActionValidityEvaluator } from '../../src/services/realtime/actionValidityEvaluator.js';
import { createConflictResolutionService } from '../../src/services/realtime/conflictResolutionService.js';
import { createDisconnectionTimerPolicyService } from '../../src/services/realtime/disconnectionTimerPolicyService.js';
import { createEventVersionGuard } from '../../src/services/realtime/eventVersionGuard.js';
import { createMatchRealtimeChannel } from '../../src/services/realtime/matchRealtimeChannel.js';
import { createMatchStateBroadcastService } from '../../src/services/realtime/matchStateBroadcastService.js';
import { createMatchStateOrderingService } from '../../src/services/realtime/matchStateOrderingService.js';
import { createOperationalSignalEmitter } from '../../src/services/realtime/operationalSignalEmitter.js';
import { createOperationalSignalRepository } from '../../src/services/realtime/operationalSignalRepository.js';
import {
  createOutageActionRejectionService,
  OUTAGE_REASON,
  OUTAGE_RETRY_CONDITION
} from '../../src/services/realtime/outageActionRejectionService.js';
import { createRapidUpdateBatchDispatcher } from '../../src/services/realtime/rapidUpdateBatchDispatcher.js';
import { createRealtimeMatchService } from '../../src/services/realtime/realtimeMatchService.js';
import { createRejoinResyncService } from '../../src/services/realtime/rejoinResyncService.js';
import { createReliabilitySummaryService } from '../../src/services/realtime/reliabilitySummaryService.js';
import { createFakeClock } from '../helpers/test-app.js';

function createBaseParticipants() {
  return [
    {
      accountId: 'account-host',
      displayName: 'Host',
      participantId: 'participant-host',
      role: ROLES.REGISTERED_USER
    },
    {
      displayName: 'Guest',
      guestSessionId: 'guest-session-1',
      participantId: 'participant-guest',
      role: ROLES.GUEST_USER
    }
  ];
}

function createBaseState(overrides = {}) {
  return {
    matchId: 'match-1',
    phase: 'active_play',
    stateVersion: 0,
    timerRemainingMs: 30000,
    turnOwnerParticipantId: 'participant-host',
    updatedAt: '2026-03-25T12:00:00.000Z',
    ...overrides
  };
}

test('realtime helper services cover ordering, validation, channel, batching, and summary branches', () => {
  const fakeClock = createFakeClock('2026-03-25T12:00:00.000Z');

  const defaultEvaluator = createActionValidityEvaluator();
  const validEvaluation = defaultEvaluator.evaluate({
    action: {},
    actionId: 'action-valid',
    match: {
      now: fakeClock.now().toISOString(),
      state: createBaseState()
    },
    participantId: 'participant-host'
  });
  assert.equal(validEvaluation.valid, true);
  assert.deepEqual(validEvaluation.reasons, []);
  const timerDefaultEvaluation = defaultEvaluator.evaluate({
    action: {},
    actionId: 'action-valid-default-timer',
    match: {
      now: fakeClock.now().toISOString(),
      state: createBaseState({
        timerRemainingMs: undefined
      })
    },
    participantId: 'participant-host'
  });
  assert.equal(timerDefaultEvaluation.timerStateEligible, true);

  const gameplayInvalidEvaluator = createActionValidityEvaluator({
    gameplayRuleValidator: {
      validateAction() {
        return false;
      }
    }
  });
  const invalidEvaluation = gameplayInvalidEvaluator.evaluate({
    action: {},
    actionId: 'action-invalid',
    match: {
      now: fakeClock.now().toISOString(),
      state: createBaseState()
    },
    participantId: 'participant-host'
  });
  assert.equal(invalidEvaluation.valid, false);
  assert.deepEqual(invalidEvaluation.reasons, ['gameplay_rule_invalid']);

  const conflictResolutionService = createConflictResolutionService();
  assert.deepEqual(
    conflictResolutionService.resolve({
      existingAcceptedAction: null,
      nextAction: { actionId: 'first' }
    }),
    {
      conflicted: false,
      winningAction: { actionId: 'first' }
    }
  );
  assert.deepEqual(
    conflictResolutionService.resolve({
      existingAcceptedAction: { actionId: 'first' },
      nextAction: { actionId: 'second' }
    }),
    {
      conflicted: true,
      rejectedActionIds: ['second'],
      winningAction: { actionId: 'first' }
    }
  );

  const timerPolicy = createDisconnectionTimerPolicyService({
    clock: {
      now: () => fakeClock.now()
    }
  });
  const priorConnectionState = createParticipantConnectionState({
    connectionState: PARTICIPANT_CONNECTION_STATE.CONNECTED,
    lastSeenAt: '2026-03-25T11:59:00.000Z',
    matchId: 'match-1',
    participantId: 'participant-guest'
  });
  const unsynchronizedState = timerPolicy.applyConnectionState(
    priorConnectionState,
    PARTICIPANT_CONNECTION_STATE.UNSYNCHRONIZED
  );
  assert.equal(unsynchronizedState.connectionState, PARTICIPANT_CONNECTION_STATE.UNSYNCHRONIZED);
  assert.equal(typeof unsynchronizedState.unsynchronizedAt, 'string');
  const recoveredState = timerPolicy.applyConnectionState(
    unsynchronizedState,
    PARTICIPANT_CONNECTION_STATE.CONNECTED
  );
  assert.equal(recoveredState.unsynchronizedAt, null);
  const lostState = timerPolicy.applyTimerLoss(recoveredState);
  assert.equal(lostState.timerLossApplied, true);
  assert.equal(lostState.canRejoin, false);
  assert.equal(timerPolicy.canRejoin(lostState), false);
  const defaultTimerPolicy = createDisconnectionTimerPolicyService();
  assert.equal(
    defaultTimerPolicy.applyConnectionState(
      priorConnectionState,
      PARTICIPANT_CONNECTION_STATE.CONNECTED
    ).connectionState,
    PARTICIPANT_CONNECTION_STATE.CONNECTED
  );

  const eventVersionGuard = createEventVersionGuard();
  assert.throws(
    () => eventVersionGuard.assertNextVersion({ currentVersion: 2, nextVersion: 4 }),
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.errorCode === 'realtime_version_gap'
  );
  assert.equal(
    eventVersionGuard.shouldApplyIncomingVersion({
      highestAppliedVersion: 3,
      incomingVersion: 2
    }),
    false
  );
  assert.equal(
    eventVersionGuard.shouldApplyIncomingVersion({
      highestAppliedVersion: 3,
      incomingVersion: 3
    }),
    true
  );
  assert.deepEqual(
    eventVersionGuard.createEventEnvelope({
      appliedFromActionId: 'action-1',
      batchWindowMs: 100,
      batched: true,
      matchId: 'match-1',
      publishedAt: '2026-03-25T12:00:01.000Z',
      state: {
        phase: 'active_play'
      },
      stateVersion: 1
    }),
    {
      eventType: 'authoritative_state_updated',
      payload: {
        appliedFromActionId: 'action-1',
        batchWindowMs: 100,
        batched: true,
        matchId: 'match-1',
        publishedAt: '2026-03-25T12:00:01.000Z',
        state: {
          phase: 'active_play'
        },
        stateVersion: 1
      }
    }
  );

  const realtimeChannel = createMatchRealtimeChannel();
  const observed = [];
  const unsubscribe = realtimeChannel.subscribe('match-1', (event) => observed.push(event));
  realtimeChannel.publish('match-1', 'participant_connection_state_changed', {
    connectionState: PARTICIPANT_CONNECTION_STATE.CONNECTED
  });
  unsubscribe();
  realtimeChannel.publish('match-1', 'authoritative_state_updated', {
    stateVersion: 2
  });
  assert.equal(observed.length, 1);
  assert.equal(realtimeChannel.listPublishedEvents('match-1').length, 2);
  realtimeChannel.clear();
  assert.deepEqual(realtimeChannel.listPublishedEvents('match-1'), []);

  const broadcastChannel = createMatchRealtimeChannel();
  const broadcastService = createMatchStateBroadcastService({
    realtimeChannel: broadcastChannel
  });
  broadcastService.publishConnectionState({
    connectionState: PARTICIPANT_CONNECTION_STATE.DISCONNECTED,
    matchId: 'match-1',
    participantId: 'participant-guest',
    timerLossApplied: false
  });
  broadcastService.publishConflictResolved({
    matchId: 'match-1',
    rejectedActionIds: ['action-2'],
    resolvedAt: '2026-03-25T12:00:02.000Z',
    winningActionId: 'action-1'
  });
  broadcastService.publishStateUpdate({
    matchId: 'match-1',
    publishedAt: '2026-03-25T12:00:03.000Z',
    state: {
      stateVersion: 1
    },
    stateVersion: 1
  });
  const broadcastEvents = broadcastService.listPublishedEvents('match-1');
  assert.equal(broadcastEvents[1].payload.resolutionRule, 'first_valid_server_received');
  assert.equal(broadcastEvents[1].payload.resolvedAt, '2026-03-25T12:00:02.000Z');
  assert.equal(broadcastEvents[2].payload.batchWindowMs, 0);

  const orderingService = createMatchStateOrderingService({
    clock: {
      now: () => fakeClock.now()
    }
  });
  const orderedState = orderingService.advance({
    appliedFromActionId: 'action-1',
    currentState: createBaseState(),
    patch: {
      turnOwnerParticipantId: 'participant-guest'
    }
  });
  assert.equal(orderedState.stateVersion, 1);
  assert.equal(orderedState.state.stateVersion, 1);
  assert.equal(orderedState.state.turnOwnerParticipantId, 'participant-guest');
  const orderedFromImplicitZero = orderingService.advance({
    currentState: {
      matchId: 'match-2',
      updatedAt: '2026-03-25T12:00:00.000Z'
    }
  });
  assert.equal(orderedFromImplicitZero.stateVersion, 1);
  assert.equal(
    createMatchStateOrderingService()
      .advance({
        currentState: {
          matchId: 'match-3'
        }
      })
      .stateVersion,
    1
  );

  const repositoryClock = createFakeClock('2026-03-25T12:00:00.000Z');
  const operationalSignalRepository = createOperationalSignalRepository({
    clock: {
      now: () => repositoryClock.now()
    }
  });
  operationalSignalRepository.record({
    details: {
      previousVersion: 2
    },
    matchId: 'match-ops',
    participantId: 'participant-guest',
    recordedAt: repositoryClock.now().toISOString(),
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.ORDERING_ANOMALY,
    value: 3
  });
  repositoryClock.advanceByMilliseconds(31 * 24 * 60 * 60 * 1000);
  operationalSignalRepository.record({
    details: {
      retryCondition: OUTAGE_RETRY_CONDITION
    },
    matchId: 'match-ops',
    participantId: 'participant-host',
    recordedAt: repositoryClock.now().toISOString(),
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.OUTAGE_ACTION_REJECTION,
    value: OUTAGE_REASON
  });
  operationalSignalRepository.record({
    details: {
      delayMs: 4200
    },
    matchId: 'match-ops',
    participantId: 'participant-guest',
    recordedAt: repositoryClock.now().toISOString(),
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    value: 4200
  });
  const filteredSignals = operationalSignalRepository.listByMatch('match-ops', {
    from: repositoryClock.now().toISOString(),
    participantId: 'participant-guest',
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    to: repositoryClock.now().toISOString()
  });
  assert.equal(filteredSignals.length, 1);
  assert.equal(filteredSignals[0].signalType, MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY);
  assert.deepEqual(
    operationalSignalRepository.listByMatch('match-ops', {
      from: new Date(repositoryClock.now().getTime() + 1).toISOString()
    }),
    []
  );
  assert.deepEqual(
    operationalSignalRepository.listByMatch('match-ops', {
      to: new Date(repositoryClock.now().getTime() - 1).toISOString()
    }),
    []
  );
  assert.deepEqual(operationalSignalRepository.listByMatch('unknown-match'), []);

  const emittedRepository = createOperationalSignalRepository({
    clock: {
      now: () => fakeClock.now()
    }
  });
  const operationalSignalEmitter = createOperationalSignalEmitter({
    clock: {
      now: () => fakeClock.now()
    },
    operationalSignalRepository: emittedRepository
  });
  operationalSignalEmitter.emitOrderingAnomaly({
    detectedVersion: 5,
    matchId: 'match-emit',
    participantId: 'participant-host',
    previousVersion: 4
  });
  operationalSignalEmitter.emitOutageActionRejection({
    matchId: 'match-emit',
    participantId: 'participant-host',
    reason: OUTAGE_REASON,
    retryCondition: OUTAGE_RETRY_CONDITION
  });
  operationalSignalEmitter.emitResyncDelay({
    delayMs: 1800,
    matchId: 'match-emit',
    participantId: 'participant-guest'
  });
  createOperationalSignalEmitter({
    operationalSignalRepository: emittedRepository
  }).emitResyncDelay({
    delayMs: 900,
    matchId: 'match-emit-default-clock',
    participantId: 'participant-guest'
  });
  const emittedSignals = emittedRepository.listByMatch('match-emit');
  assert.deepEqual(
    emittedSignals.map((signal) => signal.signalType),
    [
      MATCH_OPERATIONAL_SIGNAL_TYPE.ORDERING_ANOMALY,
      MATCH_OPERATIONAL_SIGNAL_TYPE.OUTAGE_ACTION_REJECTION,
      MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY
    ]
  );

  const outageActionRejectionService = createOutageActionRejectionService();
  const outageError = outageActionRejectionService.createApiError();
  assert.equal(outageError.status, 503);
  assert.equal(outageError.retryable, true);
  assert.deepEqual(outageActionRejectionService.toResponseBody(), {
    message: OUTAGE_REASON,
    retryCondition: OUTAGE_RETRY_CONDITION,
    validationStatus: 'rejected_unavailable'
  });

  const batchDispatcher = createRapidUpdateBatchDispatcher();
  assert.equal(batchDispatcher.flush('missing-match'), null);
  assert.deepEqual(
    batchDispatcher.enqueue({
      matchId: 'match-batch',
      orderedState: {
        publishedAt: '2026-03-25T12:00:01.000Z',
        state: {
          stateVersion: 1
        }
      }
    }),
    {
      batched: false,
      ready: false
    }
  );
  assert.deepEqual(
    batchDispatcher.enqueue({
      matchId: 'match-batch',
      orderedState: {
        publishedAt: '2026-03-25T12:00:02.000Z',
        state: {
          stateVersion: 2
        }
      }
    }),
    {
      batched: true,
      ready: false
    }
  );
  const flushedBatch = batchDispatcher.flush('match-batch');
  assert.equal(flushedBatch.batched, true);
  assert.equal(flushedBatch.batchWindowMs, 100);
  assert.equal(flushedBatch.updateCount, 2);
  assert.equal(flushedBatch.orderedState.state.stateVersion, 2);

  const rejoinResyncService = createRejoinResyncService();
  const resyncResponse = rejoinResyncService.createResponse({
    match: {
      createdAt: '2026-03-25T12:00:00.000Z',
      matchId: 'match-resync',
      state: {
        matchId: 'match-resync',
        stateVersion: 4
      }
    },
    participantConnectionState: createParticipantConnectionState({
      connectionState: PARTICIPANT_CONNECTION_STATE.REJOINING,
      matchId: 'match-resync',
      participantId: 'participant-guest'
    })
  });
  assert.equal(resyncResponse.stateVersion, 4);
  assert.equal(resyncResponse.resyncStatus.lastSnapshotAt, '2026-03-25T12:00:00.000Z');

  const reliabilitySummaryService = createReliabilitySummaryService();
  const summary = reliabilitySummaryService.summarize({
    match: {
      createdAt: '2026-03-25T12:00:00.000Z',
      matchId: 'match-summary',
      metrics: {
        authoritativeConsistencyViolations: 1,
        degradedIntervalsMinutes: [],
        degradedNetworkRecoveries: [],
        outageRecoveryDurationsMs: [2500, 4100]
      },
      state: {
        updatedAt: '2026-03-25T12:00:05.000Z'
      }
    }
  });
  assert.equal(summary.observed.resyncWithinTargetRatePercent, 100);
  assert.equal(summary.observed.outageRecoveryWithin3SecondsRatePercent, 50);
  assert.equal(summary.observed.outageRecoveryWithin5SecondsRatePercent, 100);
  assert.equal(summary.policyCompliant, false);
  const zeroOutageSummary = reliabilitySummaryService.summarize({
    match: {
      createdAt: '2026-03-25T12:00:00.000Z',
      matchId: 'match-summary-zero',
      metrics: {
        authoritativeConsistencyViolations: 0,
        degradedIntervalsMinutes: [5],
        degradedNetworkRecoveries: [9000],
        outageRecoveryDurationsMs: []
      },
      state: {}
    }
  });
  assert.equal(zeroOutageSummary.observed.outageRecoveryWithin3SecondsRatePercent, 100);
  assert.equal(zeroOutageSummary.observed.outageRecoveryWithin5SecondsRatePercent, 100);
  assert.equal(zeroOutageSummary.review.evaluatedAt, '2026-03-25T12:00:00.000Z');

  const signal = createMatchOperationalSignal({
    matchId: 'match-direct',
    recordedAt: '2026-03-25T12:00:00.000Z',
    signalId: 'signal-1',
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.RESYNC_DELAY,
    value: 1200
  });
  assert.deepEqual(signal.details, {});
  assert.equal(signal.participantId, null);
});

test('realtime match service covers authorization, lifecycle, invalid actions, conflicts, and outage signals', () => {
  const fakeClock = createFakeClock('2026-03-25T12:00:00.000Z');
  const operationalSignalRepository = createOperationalSignalRepository({
    clock: {
      now: () => fakeClock.now()
    }
  });
  const operationalSignalEmitter = createOperationalSignalEmitter({
    clock: {
      now: () => fakeClock.now()
    },
    operationalSignalRepository
  });
  const service = createRealtimeMatchService({
    clock: {
      now: () => fakeClock.now()
    },
    operationalSignalEmitter,
    operationalSignalRepository
  });

  service.createMatch({
    matchId: 'match-service',
    participants: createBaseParticipants(),
    turnOwnerParticipantId: 'participant-host'
  });

  assert.equal(service.flushPendingUpdates('match-service'), null);
  assert.throws(
    () => service.getMatch('missing-match'),
    (error) =>
      error instanceof ApiError && error.status === 404 && error.errorCode === 'match_not_found'
  );

  assert.equal(
    service.authorizeActionActor({
      actor: {
        accountId: 'account-host',
        role: ROLES.REGISTERED_USER
      },
      matchId: 'match-service',
      participantId: 'participant-host'
    }).participantId,
    'participant-host'
  );
  assert.equal(
    service.authorizeReviewActor({
      actor: {
        role: ROLES.ADMIN
      },
      matchId: 'match-service',
      participantId: 'participant-host'
    }),
    null
  );
  assert.equal(
    service.authorizeReviewActor({
      actor: {
        accountId: 'account-host',
        role: ROLES.REGISTERED_USER
      },
      matchId: 'match-service',
      participantId: 'participant-host'
    }).participantId,
    'participant-host'
  );
  assert.throws(
    () =>
      service.authorizeActionActor({
        actor: {
          role: ROLES.ADMIN
        },
        matchId: 'match-service',
        participantId: 'participant-host'
      }),
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.message === 'Admin review access does not permit live match participation.'
  );
  assert.throws(
    () =>
      service.authorizeActionActor({
        actor: {
          guestSessionId: 'wrong-guest-session',
          role: ROLES.GUEST_USER
        },
        matchId: 'match-service',
        participantId: 'participant-guest'
      }),
    (error) =>
      error instanceof ApiError &&
      error.status === 403 &&
      error.errorCode === 'match_submission_forbidden'
  );

  const invalidActionResult = service.submitAction({
    action: {
      actionId: 'host-invalid-payload',
      expectedVersion: 0,
      payload: 'not-an-object'
    },
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-service',
    participantId: 'participant-host'
  });
  assert.equal(invalidActionResult.validationStatus, 'rejected_invalid');
  assert.equal(invalidActionResult.reasonCode, 'action_payload_invalid');
  assert.equal(invalidActionResult.evaluation.valid, true);

  const acceptedActionResult = service.submitAction({
    action: {
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest',
      scores: {
        host: 1
      },
      summary: 'host played',
      timerRemainingMs: 25000
    },
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-service',
    participantId: 'participant-host'
  });
  assert.equal(acceptedActionResult.validationStatus, 'accepted');
  assert.equal(acceptedActionResult.stateVersion, 1);
  assert.equal(acceptedActionResult.event.payload.stateVersion, 1);
  assert.equal(service.getMatch('match-service').state.stateVersion, 1);

  const conflictResult = service.submitAction({
    action: {
      actionId: 'stale-conflict',
      expectedVersion: 0
    },
    actor: {
      guestSessionId: 'guest-session-1',
      role: ROLES.GUEST_USER
    },
    matchId: 'match-service',
    participantId: 'participant-guest'
  });
  assert.equal(conflictResult.validationStatus, 'rejected_conflict');
  assert.equal(conflictResult.winningActionId, acceptedActionResult.actionId);

  const unsynchronizedConnection = service.markParticipantDisconnected({
    matchId: 'match-service',
    participantId: 'participant-guest',
    unsynchronized: true
  });
  assert.equal(
    unsynchronizedConnection.connectionState,
    PARTICIPANT_CONNECTION_STATE.UNSYNCHRONIZED
  );
  assert.equal(
    service.getConnectionState('match-service', 'participant-guest').connectionState,
    PARTICIPANT_CONNECTION_STATE.UNSYNCHRONIZED
  );

  const rejoinResponse = service.joinOrResync({
    actor: {
      guestSessionId: 'guest-session-1',
      role: ROLES.GUEST_USER
    },
    matchId: 'match-service',
    mode: 'resync',
    participantId: 'participant-guest',
    resyncDelayMs: 1200
  });
  assert.equal(
    rejoinResponse.participantConnectionState.connectionState,
    PARTICIPANT_CONNECTION_STATE.REJOINING
  );
  assert.equal(rejoinResponse.authoritativeState.stateVersion, 1);
  assert.equal(
    service.getConnectionState('match-service', 'participant-guest').connectionState,
    PARTICIPANT_CONNECTION_STATE.CONNECTED
  );

  service.recordDegradedRecovery({
    durationMs: 8200,
    intervalMinutes: 7,
    matchId: 'match-service'
  });
  service.recordLatencySample({
    durationMs: 900,
    matchId: 'match-service'
  });
  service.recordOutageRecovery({
    durationMs: 2200,
    matchId: 'match-service'
  });
  assert.deepEqual(service.getMatch('match-service').metrics.latencySamplesMs, [900]);

  service.setServerAvailability({
    matchId: 'match-service',
    status: 'temporarily_unavailable'
  });
  assert.throws(
    () =>
      service.submitAction({
        action: {
          actionId: 'outage-action',
          expectedVersion: 1
        },
        actor: {
          guestSessionId: 'guest-session-1',
          role: ROLES.GUEST_USER
        },
        matchId: 'match-service',
        participantId: 'participant-guest'
      }),
    (error) =>
      error instanceof ApiError &&
      error.status === 503 &&
      error.errorCode === 'realtime_service_unavailable'
  );

  const outageSignals = service.getOperationalSignals('match-service', {
    signalType: MATCH_OPERATIONAL_SIGNAL_TYPE.OUTAGE_ACTION_REJECTION
  });
  assert.equal(outageSignals.length, 1);
  assert.equal(outageSignals[0].details.retryCondition, OUTAGE_RETRY_CONDITION);

  service.applyTimerLoss({
    matchId: 'match-service',
    participantId: 'participant-guest'
  });
  assert.throws(
    () =>
      service.joinOrResync({
        actor: {
          guestSessionId: 'guest-session-1',
          role: ROLES.GUEST_USER
        },
        matchId: 'match-service',
        participantId: 'participant-guest'
      }),
    (error) =>
      error instanceof ApiError &&
      error.status === 409 &&
      error.errorCode === 'timer_loss_finalized'
  );

  const events = service.listPublishedEvents('match-service');
  assert.equal(events.some((event) => event.eventType === 'action_conflict_resolved'), true);
  assert.equal(
    events.some((event) => event.eventType === 'participant_connection_state_changed'),
    true
  );
  assert.equal(
    service.getReliabilitySummary('match-service').review.degradedIntervalObservedMinutes,
    7
  );
});

test('realtime match service covers default create-match and submit-action fallback paths', () => {
  const fakeClock = createFakeClock('2026-03-25T12:00:00.000Z');
  const service = createRealtimeMatchService({
    clock: {
      now: () => fakeClock.now()
    }
  });

  const createdMatch = service.createMatch({
    matchId: 'match-defaults',
    participants: [
      {
        accountId: 'account-default-host',
        participantId: 'participant-default-host',
        role: ROLES.REGISTERED_USER
      },
      {
        guestSessionId: 'guest-default',
        participantId: 'participant-default-guest',
        role: ROLES.GUEST_USER
      }
    ],
    turnOwnerParticipantId: 'participant-default-host'
  });
  assert.equal(createdMatch.state.phase, 'active_play');
  assert.equal(createdMatch.state.timerRemainingMs, 30000);
  assert.deepEqual(createdMatch.state.scores, {});
  assert.equal(createdMatch.participants[0].displayName, 'participant-default-host');
  assert.equal(createdMatch.participants[1].displayName, 'participant-default-guest');

  const disconnectState = service.markParticipantDisconnected({
    matchId: 'match-defaults',
    participantId: 'participant-default-guest'
  });
  assert.equal(disconnectState.connectionState, PARTICIPANT_CONNECTION_STATE.DISCONNECTED);

  let subscriberEventCount = 0;
  const unsubscribe = service.subscribe('match-defaults', () => {
    subscriberEventCount += 1;
  });

  const acceptedResult = service.submitAction({
    action: {},
    actor: {
      accountId: 'account-default-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-defaults',
    participantId: 'participant-default-host'
  });
  unsubscribe();

  assert.equal(typeof acceptedResult.actionId, 'string');
  assert.equal(acceptedResult.validationStatus, 'accepted');
  assert.equal(acceptedResult.event.payload.appliedFromActionId, acceptedResult.actionId);
  assert.equal(acceptedResult.event.payload.state.phase, 'active_play');
  assert.deepEqual(acceptedResult.event.payload.state.scores, {});
  assert.equal(acceptedResult.event.payload.state.timerRemainingMs, 30000);
  assert.equal(
    acceptedResult.event.payload.state.turnOwnerParticipantId,
    'participant-default-host'
  );
  assert.equal(subscriberEventCount, 1);

  service.recordDegradedRecovery({
    durationMs: 9500,
    matchId: 'match-defaults'
  });
  assert.equal(
    service.getReliabilitySummary('match-defaults').review.degradedIntervalObservedMinutes,
    5
  );
});

test('realtime match service maps evaluator-only invalid and out-of-turn rejections', () => {
  const service = createRealtimeMatchService({
    actionValidityEvaluator: {
      evaluate({ action, actionId, participantId }) {
        return action.rejectionReason === 'turn_not_owned_by_participant'
          ? {
            actionId,
            canonicalRelationshipValid: true,
            evaluatedAt: '2026-03-25T12:00:00.000Z',
            gameplayRuleValid: true,
            participantId,
            reasons: ['turn_not_owned_by_participant'],
            sessionValid: true,
            timerStateEligible: true,
            turnOwnershipValid: false,
            valid: false
          }
          : {
            actionId,
            canonicalRelationshipValid: true,
            evaluatedAt: '2026-03-25T12:00:00.000Z',
            gameplayRuleValid: false,
            participantId,
            reasons: ['gameplay_rule_invalid'],
            sessionValid: true,
            timerStateEligible: true,
            turnOwnershipValid: true,
            valid: false
          };
      }
    },
    validateAuthoritativeAction: {
      validate() {
        return {
          reasonCode: null,
          validationStatus: 'accepted',
          valid: true
        };
      }
    }
  });

  service.createMatch({
    matchId: 'match-evaluator-rejection',
    participants: createBaseParticipants(),
    turnOwnerParticipantId: 'participant-host'
  });

  const invalidResult = service.submitAction({
    action: {
      rejectionReason: 'gameplay_rule_invalid'
    },
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-evaluator-rejection',
    participantId: 'participant-host'
  });
  assert.equal(invalidResult.validationStatus, 'rejected_invalid');
  assert.equal(invalidResult.reasonCode, 'gameplay_rule_invalid');

  const outOfTurnResult = service.submitAction({
    action: {
      rejectionReason: 'turn_not_owned_by_participant'
    },
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-evaluator-rejection',
    participantId: 'participant-host'
  });
  assert.equal(outOfTurnResult.validationStatus, 'rejected_out_of_turn');
  assert.equal(outOfTurnResult.reasonCode, 'turn_not_owned_by_participant');
});

test('realtime match service covers outage action-id fallback and empty evaluator-reason fallback', () => {
  const fakeClock = createFakeClock('2026-03-25T12:00:00.000Z');
  const operationalSignalRepository = createOperationalSignalRepository({
    clock: {
      now: () => fakeClock.now()
    }
  });
  const service = createRealtimeMatchService({
    clock: {
      now: () => fakeClock.now()
    },
    operationalSignalRepository
  });

  service.createMatch({
    matchId: 'match-outage-fallback',
    participants: createBaseParticipants(),
    turnOwnerParticipantId: 'participant-host'
  });

  service.setServerAvailability({
    matchId: 'match-outage-fallback',
    status: 'degraded'
  });

  assert.throws(
    () =>
      service.submitAction({
        actor: {
          accountId: 'account-host',
          role: ROLES.REGISTERED_USER
        },
        matchId: 'match-outage-fallback',
        participantId: 'participant-host'
      }),
    (error) =>
      error instanceof ApiError &&
      error.details?.actionId === null &&
      error.details?.validationStatus === 'rejected_unavailable'
  );
  assert.throws(
    () =>
      service.submitAction({
        action: {},
        actor: {
          accountId: 'account-host',
          role: ROLES.REGISTERED_USER
        },
        matchId: 'match-outage-fallback',
        participantId: 'participant-host'
      }),
    (error) =>
      error instanceof ApiError &&
      error.details?.actionId === null &&
      error.details?.validationStatus === 'rejected_unavailable'
  );

  const fallbackReasonService = createRealtimeMatchService({
    actionValidityEvaluator: {
      evaluate({ actionId, participantId }) {
        return {
          actionId,
          canonicalRelationshipValid: true,
          evaluatedAt: '2026-03-25T12:00:00.000Z',
          gameplayRuleValid: true,
          participantId,
          reasons: [],
          sessionValid: true,
          timerStateEligible: true,
          turnOwnershipValid: true,
          valid: false
        };
      }
    },
    validateAuthoritativeAction: {
      validate() {
        return {
          reasonCode: null,
          validationStatus: 'accepted',
          valid: true
        };
      }
    }
  });

  fallbackReasonService.createMatch({
    matchId: 'match-empty-reasons',
    participants: createBaseParticipants(),
    turnOwnerParticipantId: 'participant-host'
  });

  const fallbackResult = fallbackReasonService.submitAction({
    action: {},
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-empty-reasons',
    participantId: 'participant-host'
  });
  assert.equal(fallbackResult.validationStatus, 'rejected_invalid');
  assert.equal(fallbackResult.reasonCode, 'action_payload_invalid');

  const explicitReasonService = createRealtimeMatchService({
    actionValidityEvaluator: {
      evaluate({ actionId, participantId }) {
        return {
          actionId,
          canonicalRelationshipValid: true,
          evaluatedAt: '2026-03-25T12:00:00.000Z',
          gameplayRuleValid: false,
          participantId,
          reasons: ['gameplay_rule_invalid'],
          sessionValid: true,
          timerStateEligible: true,
          turnOwnershipValid: true,
          valid: false
        };
      }
    },
    validateAuthoritativeAction: {
      validate() {
        return {
          reasonCode: null,
          validationStatus: 'accepted',
          valid: true
        };
      }
    }
  });
  explicitReasonService.createMatch({
    matchId: 'match-explicit-reason',
    participants: createBaseParticipants(),
    turnOwnerParticipantId: 'participant-host'
  });
  const explicitReasonResult = explicitReasonService.submitAction({
    action: {},
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-explicit-reason',
    participantId: 'participant-host'
  });
  assert.equal(explicitReasonResult.validationStatus, 'rejected_invalid');
  assert.equal(explicitReasonResult.reasonCode, 'gameplay_rule_invalid');

  const turnReasonService = createRealtimeMatchService({
    actionValidityEvaluator: {
      evaluate({ actionId, participantId }) {
        return {
          actionId,
          canonicalRelationshipValid: true,
          evaluatedAt: '2026-03-25T12:00:00.000Z',
          gameplayRuleValid: true,
          participantId,
          reasons: ['turn_not_owned_by_participant'],
          sessionValid: true,
          timerStateEligible: true,
          turnOwnershipValid: false,
          valid: false
        };
      }
    },
    validateAuthoritativeAction: {
      validate() {
        return {
          reasonCode: null,
          validationStatus: 'accepted',
          valid: true
        };
      }
    }
  });
  turnReasonService.createMatch({
    matchId: 'match-turn-reason',
    participants: createBaseParticipants(),
    turnOwnerParticipantId: 'participant-host'
  });
  const turnReasonResult = turnReasonService.submitAction({
    action: {},
    actor: {
      accountId: 'account-host',
      role: ROLES.REGISTERED_USER
    },
    matchId: 'match-turn-reason',
    participantId: 'participant-host'
  });
  assert.equal(turnReasonResult.validationStatus, 'rejected_out_of_turn');
  assert.equal(turnReasonResult.reasonCode, 'turn_not_owned_by_participant');
});
