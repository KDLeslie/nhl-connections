/* Purpose: Cover UC-46 disconnect handling services and branch paths. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createConnectionStatePolicy } from '../../src/services/connection/connectionStatePolicy.js';
import { createReconnectIdentityGuard } from '../../src/services/auth/reconnectIdentityGuard.js';
import { createMatchEventPublisher } from '../../src/realtime/matchEventPublisher.js';
import { createDisconnectDiagnosticsRecorder } from '../../src/services/telemetry/disconnectDiagnosticsRecorder.js';
import { createTurnTimerAuthorityService } from '../../src/services/match/turnTimerAuthorityService.js';
import { createTimeoutOutcomeResolver } from '../../src/services/match/timeoutOutcomeResolver.js';
import { createTimeoutOutcomeGateway } from '../../src/realtime/timeoutOutcomeGateway.js';
import { createTimeoutResultDeliveryService } from '../../src/services/match/timeoutResultDeliveryService.js';
import { createReconnectService } from '../../src/services/connection/reconnectService.js';
import { createResyncSnapshotGateway } from '../../src/realtime/resyncSnapshotGateway.js';
import { createConnectionStatusGateway } from '../../src/realtime/connectionStatusGateway.js';

function createClock(iso = '2026-04-01T00:00:00.000Z') {
  let now = new Date(iso);
  return {
    advance(ms) {
      now = new Date(now.getTime() + ms);
      return now;
    },
    now() {
      return new Date(now);
    }
  };
}

test('connectionStatePolicy transitions maintain eligibility branches', () => {
  const clock = createClock();
  const policy = createConnectionStatePolicy({
    clock
  });

  const initial = policy.ensureState({
    matchId: 'match-1',
    participantId: 'p1'
  });
  assert.equal(initial.connectionState, 'connected');
  assert.equal(initial.actionEligibility, 'eligible');

  const disconnected = policy.markDisconnected({
    matchId: 'match-1',
    participantId: 'p1'
  });
  assert.equal(disconnected.connectionState, 'disconnected');
  assert.equal(disconnected.actionEligibility, 'blocked_until_resync');

  const timeoutLost = policy.markTimeoutLoss({
    matchId: 'match-1',
    participantId: 'p1'
  });
  assert.equal(timeoutLost.actionEligibility, 'timeout_lost');

  const disconnectedAfterLoss = policy.markDisconnected({
    matchId: 'match-1',
    participantId: 'p1'
  });
  assert.equal(disconnectedAfterLoss.actionEligibility, 'timeout_lost');

  const connectedAfterLoss = policy.markConnected({
    matchId: 'match-1',
    participantId: 'p1'
  });
  assert.equal(connectedAfterLoss.actionEligibility, 'timeout_lost');

  const unresponsiveAfterLoss = policy.markUnresponsive({
    matchId: 'match-1',
    participantId: 'p1'
  });
  assert.equal(unresponsiveAfterLoss.actionEligibility, 'timeout_lost');

  const unresponsive = policy.markUnresponsive({
    matchId: 'match-1',
    participantId: 'p2'
  });
  assert.equal(unresponsive.connectionState, 'unresponsive');

  const rejoining = policy.markRejoining({
    matchId: 'match-1',
    participantId: 'p2'
  });
  assert.equal(rejoining.connectionState, 'rejoining');
});

test('reconnectIdentityGuard enforces registered and guest identity matches', () => {
  const guard = createReconnectIdentityGuard();

  assert.equal(
    guard.validate({
      actor: { accountId: 'acct-1', role: 'registered_user' },
      participant: { accountId: 'acct-1', participantId: 'p1', role: 'registered_user' }
    }).allowed,
    true
  );
  assert.equal(
    guard.validate({
      actor: { accountId: 'acct-2', role: 'registered_user' },
      participant: { accountId: 'acct-1', participantId: 'p1', role: 'registered_user' }
    }).allowed,
    false
  );
  assert.equal(
    guard.validate({
      actor: { guestSessionId: 'guest-1', role: 'guest_user' },
      participant: { guestSessionId: 'guest-1', participantId: 'p2', role: 'guest_user' }
    }).allowed,
    true
  );
  assert.equal(
    guard.validate({
      actor: { guestSessionId: 'guest-2', role: 'guest_user' },
      participant: { guestSessionId: 'guest-1', participantId: 'p2', role: 'guest_user' }
    }).allowed,
    false
  );
  assert.equal(
    guard.validate({
      actor: null,
      participant: null
    }).allowed,
    false
  );
  assert.equal(
    guard.validate({
      actor: { accountId: 'acct-1', role: 'registered_user' },
      participant: { participantId: 'p3', role: 'spectator' }
    }).allowed,
    false
  );
});

test('matchEventPublisher publishes, lists, and unsubscribes listeners', () => {
  const publisher = createMatchEventPublisher();
  assert.equal(
    publisher.listPublishedEvents({ channel: 'connection-status', matchId: 'match-empty' }).length,
    0
  );
  let received = 0;
  const unsubscribe = publisher.subscribe({
    channel: 'connection-status',
    matchId: 'match-1',
    listener: () => {
      received += 1;
    }
  });

  publisher.publish({
    channel: 'connection-status',
    matchId: 'match-1',
    eventType: 'opponent_disconnected',
    payload: { matchId: 'match-1' }
  });
  assert.equal(received, 1);
  assert.equal(publisher.listPublishedEvents({ channel: 'connection-status', matchId: 'match-1' }).length, 1);

  unsubscribe();
  publisher.clear();
  publisher.publish({
    channel: 'connection-status',
    matchId: 'match-1',
    eventType: 'opponent_reconnected',
    payload: { matchId: 'match-1' }
  });
  assert.equal(received, 1);
});

test('connectionStatusGateway subscribe receives opponent events', () => {
  const clock = createClock();
  const publisher = createMatchEventPublisher();
  const gateway = createConnectionStatusGateway({
    clock,
    matchEventPublisher: publisher
  });
  let events = 0;
  const unsubscribe = gateway.subscribe('match-1', () => {
    events += 1;
  });

  gateway.publishOpponentDisconnected({
    matchId: 'match-1',
    subjectParticipantId: 'p1'
  });
  assert.equal(events, 1);
  gateway.publishOpponentReconnected({
    matchId: 'match-1',
    subjectParticipantId: 'p1'
  });
  assert.equal(gateway.listPublishedEvents('match-1').length, 2);
  unsubscribe();
});

test('disconnectDiagnosticsRecorder summarizes counts and rates', () => {
  const recorder = createDisconnectDiagnosticsRecorder();
  const empty = recorder.summarize('match-1');
  assert.equal(empty.reconnectSuccessRate, 0);
  assert.equal(empty.averageRestoreLatencyMs, 0);

  recorder.recordReconnectAttempt('match-1');
  recorder.recordReconnectSuccess('match-1', 120);
  recorder.recordDisconnectDetected('match-1');
  recorder.recordUnresponsiveFallback('match-1');
  recorder.recordIdentityMismatchReject('match-1');

  const summary = recorder.summarize('match-1');
  assert.equal(summary.reconnectAttemptCount, 1);
  assert.equal(summary.reconnectSuccessCount, 1);
  assert.equal(summary.reconnectSuccessRate, 1);
  assert.equal(summary.averageRestoreLatencyMs, 120);
  assert.equal(summary.disconnectDetectedCount, 1);
  assert.equal(summary.unresponsiveFallbackCount, 1);
  assert.equal(summary.identityMismatchRejectCount, 1);
});

test('turnTimerAuthorityService advances timers and rotates turns on expiry', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    matchId: 'match-1',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ],
    state: {
      timerRemainingMs: 500,
      turnOwnerParticipantId: 'p1'
    }
  };

  const partial = service.applyTimerTick({ match, elapsedMs: 200 });
  assert.equal(partial.turnExpired, false);
  assert.equal(partial.timerRemainingMs, 300);

  const expired = service.applyTimerTick({ match, elapsedMs: 300 });
  assert.equal(expired.turnExpired, true);
  assert.equal(expired.turnLostParticipantId, 'p1');
  assert.equal(match.state.turnOwnerParticipantId, 'p2');

  const emptyMatch = {
    matchId: 'match-2',
    participants: [],
    state: {
      timerRemainingMs: 10,
      turnOwnerParticipantId: null
    }
  };
  const emptyExpired = service.applyTimerTick({ match: emptyMatch, elapsedMs: 10 });
  assert.equal(emptyExpired.turnExpired, true);
  assert.equal(emptyExpired.turnOwnerParticipantId, null);

  const unknownOwnerMatch = {
    matchId: 'match-3',
    participants: [{ participantId: 'p1' }],
    state: {
      timerRemainingMs: 5,
      turnOwnerParticipantId: 'missing'
    }
  };
  const unknownOwner = service.applyTimerTick({ match: unknownOwnerMatch, elapsedMs: 5 });
  assert.equal(unknownOwner.turnOwnerParticipantId, 'p1');

  const missingFirstIdMatch = {
    matchId: 'match-5',
    participants: [{}],
    state: {
      timerRemainingMs: 5,
      turnOwnerParticipantId: 'missing'
    }
  };
  const missingFirstId = service.applyTimerTick({ match: missingFirstIdMatch, elapsedMs: 5 });
  assert.equal(missingFirstId.turnOwnerParticipantId, null);

  const missingNextIdMatch = {
    matchId: 'match-6',
    participants: [{ participantId: 'p1' }, {}],
    state: {
      timerRemainingMs: 5,
      turnOwnerParticipantId: 'p1'
    }
  };
  const missingNextId = service.applyTimerTick({ match: missingNextIdMatch, elapsedMs: 5 });
  assert.equal(missingNextId.turnOwnerParticipantId, 'p1');
});

test('timeoutOutcomeResolver covers disconnected, unresponsive, and both-disconnected paths', () => {
  const clock = createClock();
  const policy = createConnectionStatePolicy({ clock });
  const resolver = createTimeoutOutcomeResolver({
    clock,
    connectionStatePolicy: policy
  });

  const match = {
    matchId: 'match-1',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ],
    state: {
      turnOwnerParticipantId: 'p1'
    }
  };

  policy.markDisconnected({ matchId: 'match-1', participantId: 'p2' });
  const disconnectedOutcome = resolver.resolve({ match });
  assert.equal(disconnectedOutcome.outcomeReason, 'disconnect_timeout');
  assert.equal(disconnectedOutcome.losingParticipantId, 'p2');

  const connectedMatch = {
    matchId: 'match-2',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ],
    state: {
      turnOwnerParticipantId: 'p1'
    }
  };
  const unresponsiveOutcome = resolver.resolve({ match: connectedMatch });
  assert.equal(unresponsiveOutcome.outcomeReason, 'unresponsive_timeout');
  assert.equal(unresponsiveOutcome.losingParticipantId, 'p1');

  const bothMatch = {
    matchId: 'match-3',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ],
    state: {
      turnOwnerParticipantId: 'p2'
    }
  };
  policy.markDisconnected({ matchId: 'match-3', participantId: 'p1' });
  policy.markDisconnected({ matchId: 'match-3', participantId: 'p2' });
  const bothOutcome = resolver.resolve({ match: bothMatch });
  assert.equal(bothOutcome.outcomeReason, 'both_disconnected_first_timer_expired');
  assert.equal(bothOutcome.losingParticipantId, 'p2');

  const bothFallbackMatch = {
    matchId: 'match-3b',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ]
  };
  policy.markDisconnected({ matchId: 'match-3b', participantId: 'p1' });
  policy.markDisconnected({ matchId: 'match-3b', participantId: 'p2' });
  const bothFallbackOutcome = resolver.resolve({ match: bothFallbackMatch });
  assert.equal(bothFallbackOutcome.losingParticipantId, 'p1');

  const emptyMatch = {
    matchId: 'match-4',
    participants: [],
    state: {}
  };
  const emptyOutcome = resolver.resolve({ match: emptyMatch });
  assert.equal(emptyOutcome.losingParticipantId, null);
  assert.equal(emptyMatch.status, 'completed');
  assert.equal(emptyMatch.state.phase, 'completed');
});

test('timeoutOutcomeResolver covers unresponsive participants, string trigger timestamps, and legacy turn ids', () => {
  const clock = createClock();
  const policy = createConnectionStatePolicy({ clock });
  const resolver = createTimeoutOutcomeResolver({
    clock,
    connectionStatePolicy: policy
  });

  const match = {
    matchId: 'match-unresponsive-single',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ],
    state: {
      turnId: 'turn-legacy',
      turnOwnerParticipantId: 'p1'
    }
  };

  policy.markUnresponsive({ matchId: 'match-unresponsive-single', participantId: 'p2' });
  const outcome = resolver.resolve({
    match,
    triggeredAt: 'manual-trigger'
  });

  assert.equal(outcome.outcomeReason, 'unresponsive_timeout');
  assert.equal(outcome.losingParticipantId, 'p2');
  assert.equal(outcome.triggeredAt, 'manual-trigger');
  assert.equal(outcome.triggerTurnId, 'turn-legacy');
});

test('timeoutOutcomeResolver handles missing participant and state collections', () => {
  const resolver = createTimeoutOutcomeResolver({
    connectionStatePolicy: createConnectionStatePolicy()
  });

  const outcome = resolver.resolve({
    match: {
      matchId: 'match-no-state-or-participants'
    }
  });

  assert.equal(outcome.losingParticipantId, null);
  assert.equal(outcome.winningParticipantId, undefined);
  assert.equal(outcome.triggerTurnId, 'turn-unknown');
});

test('timeoutResultDeliveryService publishes per-recipient delivery metadata', () => {
  const clock = createClock();
  const publisher = createMatchEventPublisher();
  const gateway = createTimeoutOutcomeGateway({
    matchEventPublisher: publisher
  });
  const service = createTimeoutResultDeliveryService({
    clock,
    timeoutOutcomeGateway: gateway
  });
  const match = {
    matchId: 'match-1',
    participants: [
      { participantId: 'p1' },
      { participantId: 'p2' }
    ]
  };
  const outcome = {
    losingParticipantId: 'p2',
    matchId: 'match-1',
    outcomeReason: 'disconnect_timeout',
    resolutionFinalizedAt: clock.now().toISOString(),
    triggerTurnId: 'turn-1',
    triggeredAt: clock.now().toISOString(),
    winningParticipantId: 'p1'
  };

  const records = service.deliverOutcome({ match, outcome });
  assert.equal(records.length, 2);
  const events = gateway.listPublishedEvents('match-1');
  assert.equal(events.length, 2);
  assert.equal(events[0].payload.deliveryDeadlineMs, 2000);
});

test('timeout result delivery and gateway handle empty recipients and null winners', () => {
  const publisher = createMatchEventPublisher();
  const gateway = createTimeoutOutcomeGateway({
    matchEventPublisher: publisher
  });
  const service = createTimeoutResultDeliveryService({
    timeoutOutcomeGateway: gateway
  });

  gateway.publishTimeoutOutcome({
    deliveryDeadlineMs: 2000,
    deliveryLatencyMs: 0,
    matchId: 'match-null-winner',
    outcome: {
      losingParticipantId: null,
      matchId: 'match-null-winner',
      outcomeReason: 'disconnect_timeout',
      resolutionFinalizedAt: new Date().toISOString(),
      triggerTurnId: 'turn-1',
      triggeredAt: new Date().toISOString(),
      winningParticipantId: undefined
    }
  });
  assert.equal(
    gateway.listPublishedEvents('match-null-winner')[0].payload.winningParticipantId,
    null
  );

  assert.deepEqual(
    service.deliverOutcome({
      match: {
        matchId: 'match-no-recipients'
      },
      outcome: {
        resolutionFinalizedAt: new Date().toISOString()
      }
    }),
    []
  );
});

test('uc46 default clock branches cover gateways and services without injected clocks', () => {
  const publisher = createMatchEventPublisher();
  const policy = createConnectionStatePolicy();
  const outcomeResolver = createTimeoutOutcomeResolver({
    connectionStatePolicy: policy
  });
  const outcomeGateway = createTimeoutOutcomeGateway({
    matchEventPublisher: publisher
  });
  const deliveryService = createTimeoutResultDeliveryService({
    timeoutOutcomeGateway: outcomeGateway
  });
  const resyncGateway = createResyncSnapshotGateway({
    matchEventPublisher: publisher
  });
  const statusGateway = createConnectionStatusGateway({
    matchEventPublisher: publisher
  });

  const match = {
    matchId: 'match-default-clock',
    participants: [{ participantId: 'p1' }, { participantId: 'p2' }],
    state: {
      currentTurnId: 'turn-5',
      turnOwnerParticipantId: 'p1'
    }
  };
  policy.markDisconnected({ matchId: 'match-default-clock', participantId: 'p2' });
  const outcome = outcomeResolver.resolve({ match });
  assert.equal(outcome.triggerTurnId, 'turn-5');

  const records = deliveryService.deliverOutcome({ match, outcome });
  assert.equal(records.length, 2);

  const snapshot = resyncGateway.publishSnapshot({
    match: { matchId: 'match-default-clock', state: null },
    participantId: 'p1'
  });
  assert.equal(snapshot.publishedAt.endsWith('Z'), true);

  statusGateway.publishOpponentDisconnected({
    matchId: 'match-default-clock',
    subjectParticipantId: 'p2'
  });
  const latestStatusEvent = statusGateway.listPublishedEvents('match-default-clock').at(-1);
  assert.match(latestStatusEvent.payload.statusText, /disconnected/i);
});

test('resyncSnapshotGateway defaults missing state fields', () => {
  const clock = createClock();
  const publisher = createMatchEventPublisher();
  const gateway = createResyncSnapshotGateway({
    clock,
    matchEventPublisher: publisher
  });
  const snapshot = gateway.publishSnapshot({
    match: {
      matchId: 'match-1',
      state: {}
    },
    participantId: 'p1'
  });
  assert.equal(snapshot.timerRemainingMs, 0);
  assert.equal(snapshot.stateVersion, 0);
});

test('turnTimerAuthorityService initializes missing state object', () => {
  const service = createTurnTimerAuthorityService();
  const match = {
    matchId: 'match-4',
    participants: [{ participantId: 'p1' }]
  };
  const result = service.applyTimerTick({
    match,
    elapsedMs: 5
  });
  assert.equal(result.timerRemainingMs, 0);
});

test('reconnectService returns timer-expired and match-not-active responses', () => {
  const clock = createClock();
  const policy = createConnectionStatePolicy({ clock });
  const publisher = createMatchEventPublisher();
  const resyncGateway = createResyncSnapshotGateway({
    clock,
    matchEventPublisher: publisher
  });
  const statusGateway = createConnectionStatusGateway({
    clock,
    matchEventPublisher: publisher
  });
  const recorder = createDisconnectDiagnosticsRecorder();
  const guard = createReconnectIdentityGuard();
  const matchStore = new Map();
  const realtimeMatchService = {
    getMatch(matchId) {
      return matchStore.get(matchId);
    }
  };
  const service = createReconnectService({
    clock,
    connectionStatePolicy: policy,
    connectionStatusGateway: statusGateway,
    disconnectDiagnosticsRecorder: recorder,
    realtimeMatchService,
    reconnectIdentityGuard: guard,
    resyncSnapshotGateway: resyncGateway
  });

  matchStore.set('match-expired', {
    matchId: 'match-expired',
    participants: [{ accountId: 'acct-1', participantId: 'p1', role: 'registered_user' }],
    state: {
      timerRemainingMs: 0
    }
  });

  const timerExpired = service.reconnect({
    actor: { accountId: 'acct-1', role: 'registered_user' },
    matchId: 'match-expired',
    participantId: 'p1'
  });
  assert.equal(timerExpired.status, 409);

  matchStore.set('match-no-state', {
    matchId: 'match-no-state',
    participants: [{ accountId: 'acct-1', participantId: 'p1', role: 'registered_user' }]
  });
  const noState = service.reconnect({
    actor: { accountId: 'acct-1', role: 'registered_user' },
    matchId: 'match-no-state',
    participantId: 'p1'
  });
  assert.equal(noState.status, 409);

  matchStore.set('match-complete', {
    matchId: 'match-complete',
    participants: [{ accountId: 'acct-1', participantId: 'p1', role: 'registered_user' }],
    status: 'completed',
    state: {
      timerRemainingMs: 5
    }
  });
  const notActive = service.reconnect({
    actor: { accountId: 'acct-1', role: 'registered_user' },
    matchId: 'match-complete',
    participantId: 'p1'
  });
  assert.equal(notActive.status, 409);

  matchStore.set('match-missing', {
    matchId: 'match-missing',
    participants: [],
    state: {
      timerRemainingMs: 5
    }
  });
  assert.throws(() => {
    service.reconnect({
      actor: { accountId: 'acct-1', role: 'registered_user' },
      matchId: 'match-missing',
      participantId: 'unknown'
    });
  });
});

test('reconnectService default clock branch restores eligible participants and returns restoredAt', () => {
  const publisher = createMatchEventPublisher();
  const policy = createConnectionStatePolicy();
  const recorder = createDisconnectDiagnosticsRecorder();
  const guard = createReconnectIdentityGuard();
  const resyncGateway = createResyncSnapshotGateway({
    matchEventPublisher: publisher
  });
  const statusGateway = createConnectionStatusGateway({
    matchEventPublisher: publisher
  });
  const match = {
    matchId: 'match-restored',
    participants: [{ accountId: 'acct-1', participantId: 'p1', role: 'registered_user' }],
    state: { timerRemainingMs: 10 }
  };

  const service = createReconnectService({
    connectionStatePolicy: policy,
    connectionStatusGateway: statusGateway,
    disconnectDiagnosticsRecorder: recorder,
    realtimeMatchService: {
      getMatch() {
        return match;
      }
    },
    reconnectIdentityGuard: guard,
    resyncSnapshotGateway: resyncGateway
  });

  const restored = service.reconnect({
    actor: { accountId: 'acct-1', role: 'registered_user' },
    matchId: 'match-restored',
    participantId: 'p1'
  });

  assert.equal(restored.status, 200);
  assert.equal(typeof restored.restoredAt, 'string');
  assert.equal(statusGateway.listPublishedEvents('match-restored').length, 1);
});

test('reconnectService returns the default identity-mismatch reason when the guard omits one', () => {
  const service = createReconnectService({
    connectionStatePolicy: createConnectionStatePolicy(),
    connectionStatusGateway: createConnectionStatusGateway({
      matchEventPublisher: createMatchEventPublisher()
    }),
    disconnectDiagnosticsRecorder: createDisconnectDiagnosticsRecorder(),
    realtimeMatchService: {
      getMatch() {
        return {
          matchId: 'match-identity-default',
          participants: [{ participantId: 'p1', role: 'registered_user' }],
          state: { timerRemainingMs: 10 }
        };
      }
    },
    reconnectIdentityGuard: {
      validate() {
        return { allowed: false };
      }
    },
    resyncSnapshotGateway: createResyncSnapshotGateway({
      matchEventPublisher: createMatchEventPublisher()
    })
  });

  const result = service.reconnect({
    actor: { accountId: 'acct-1', role: 'registered_user' },
    matchId: 'match-identity-default',
    participantId: 'p1'
  });

  assert.equal(result.status, 403);
  assert.equal(result.body.reconnectStatus, 'rejected_identity_mismatch');
});
