/* Purpose: Cover UC-42 sync models and services, including ordering, reconnect, desync, timeout, and access-control branches. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createMockRequest } from '../helpers/mock-http.js';
import { createUc42SyncHarness } from '../helpers/uc42-sync-harness.js';
import { createDesynchronizationIncident } from '../../src/models/sync/desynchronization-incident.js';
import { createParticipantConnectionSession } from '../../src/models/sync/participant-connection-session.js';
import { createReconnectAttemptRecord } from '../../src/models/sync/reconnect-attempt-record.js';
import { createMatchSynchronizationState } from '../../src/models/sync/match-synchronization-state.js';
import { createSynchronizationUpdateEvent, SYNC_EVENT_TYPES } from '../../src/models/sync/synchronization-update-event.js';
import { createSyncPolicyProfile } from '../../src/models/sync/sync-policy-profile.js';
import { createTurnOutcomeDecision } from '../../src/models/sync/turn-outcome-decision.js';

test('UC-42 models validate policy, state transitions, and event invariants', () => {
  const policy = createSyncPolicyProfile();
  assert.equal(policy.persistentDesyncThresholdMs, 3000);
  assert.equal(policy.reconnectWindowSeconds, 30);

  const state = createMatchSynchronizationState({
    currentTurnOwnerId: 'player-1',
    matchId: 'match-1',
    stateVersion: 2,
    timerRemainingMs: 12_000,
    turnIndex: 2,
    updatedAt: '2026-03-25T18:00:00.000Z'
  });
  const nextState = state.applyAuthoritativeUpdate({
    nextTurnOwnerId: 'player-2',
    timerRemainingMs: 15_000,
    updatedAt: '2026-03-25T18:00:05.000Z'
  });
  assert.equal(nextState.stateVersion, 3);
  assert.equal(nextState.turnIndex, 3);

  const snapshotEvent = createSynchronizationUpdateEvent({
    eventType: SYNC_EVENT_TYPES.RESYNC_SNAPSHOT,
    fromVersion: 3,
    matchId: 'match-1',
    payload: {
      stateVersion: 3
    },
    publishedAt: '2026-03-25T18:00:05.000Z',
    toVersion: 3
  });
  assert.equal(snapshotEvent.eventType, 'resync_snapshot');

  const connectionSession = createParticipantConnectionSession({
    lastAppliedVersion: 2,
    matchId: 'match-1',
    playerId: 'player-1'
  })
    .markDisconnected('2026-03-25T18:01:00.000Z')
    .markReconnectSucceeded({
      appliedVersion: 4,
      reconnectedAt: '2026-03-25T18:01:05.000Z'
    });
  assert.equal(connectionSession.connectionState, 'connected');
  assert.equal(connectionSession.lastAppliedVersion, 4);

  const attemptRecord = createReconnectAttemptRecord({
    attemptNumber: 2,
    attemptedAt: '2026-03-25T18:01:02.000Z',
    backoffDelayMs: 2000,
    matchId: 'match-1',
    outcome: 'success',
    playerId: 'player-1'
  });
  assert.equal(attemptRecord.outcome, 'success');

  const persistentIncident = createDesynchronizationIncident({
    authoritativeVersion: 4,
    detectedAt: '2026-03-25T18:01:00.000Z',
    detectedClientVersion: 2,
    matchId: 'match-1',
    newerAuthoritativeUpdateReceivedAt: '2026-03-25T18:01:00.500Z',
    playerId: 'player-1'
  });
  assert.equal(persistentIncident.isPersistent(new Date('2026-03-25T18:01:04.000Z')), true);
  assert.equal(
    persistentIncident.resolve({
      outcome: 'resynced',
      resolvedAt: '2026-03-25T18:01:05.000Z'
    }).timeToResyncMs,
    5000
  );

  const timeoutDecision = createTurnOutcomeDecision({
    matchId: 'match-1',
    outcome: 'turn_lost_on_timeout',
    playerId: 'player-1',
    timerExpiredAt: '2026-03-25T18:02:00.000Z',
    turnIndex: 3,
    wasConnectedAtExpiry: false
  });
  assert.equal(timeoutDecision.outcome, 'turn_lost_on_timeout');

  assert.throws(
    () =>
      createTurnOutcomeDecision({
        matchId: 'match-1',
        outcome: 'turn_completed',
        playerId: 'player-1',
        timerExpiredAt: '2026-03-25T18:02:00.000Z',
        turnIndex: 3,
        wasConnectedAtExpiry: false
      }),
    /must lose the turn on timeout/i
  );
});

test('UC-42 services enforce version ordering, match isolation, reconnect orchestration, and stale-update handling', () => {
  const harness = createUc42SyncHarness();
  const {
    desyncDetectionService,
    reconnectOrchestratorService,
    syncChannelRouter,
    turnTimeoutOutcomeService,
    turnTimerBroadcastService,
    versionOrderingService
  } = harness.services;

  assert.equal(
    versionOrderingService.shouldApplyUpdate({
      incomingVersion: 2,
      lastAppliedVersion: 1
    }),
    true
  );
  assert.equal(
    versionOrderingService.compareVersions(3, 3),
    0
  );
  assert.throws(
    () => versionOrderingService.assertNextVersion({
      currentVersion: 2,
      nextVersion: 2
    }),
    /greater than currentVersion/i
  );

  const nextState = harness.state.applyAuthoritativeUpdate({
    nextTurnOwnerId: harness.fixture.opponentId ?? 'participant-2',
    timerRemainingMs: 18_000,
    updatedAt: '2026-03-25T18:00:05.000Z'
  });
  const turnEvent = turnTimerBroadcastService.publishTurnChanged(harness.state, nextState);
  const timerEvent = turnTimerBroadcastService.publishTimerUpdated(nextState);
  assert.equal(syncChannelRouter.routeSyncEvent(harness.fixture.matchId, turnEvent)?.eventType, 'turn_changed');
  assert.equal(timerEvent.eventType, 'timer_updated');
  assert.throws(
    () => syncChannelRouter.routeSyncEvent('other-match', turnEvent),
    /does not belong/i
  );

  reconnectOrchestratorService.registerSession({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  const reconnecting = reconnectOrchestratorService.noteDisconnect({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  assert.equal(reconnecting.connectionState, 'reconnecting');
  assert.equal(
    reconnectOrchestratorService.recordReconnectAttempt({
      attemptNumber: 1,
      matchId: harness.fixture.matchId,
      outcome: 'failed',
      playerId: harness.fixture.participantId
    }).backoffDelayMs,
    1000
  );
  const finalized = reconnectOrchestratorService.finalizeReconnect({
    matchState: nextState,
    playerId: harness.fixture.participantId
  });
  assert.equal(finalized.session.connectionState, 'connected');
  assert.equal(finalized.snapshot.eventType, 'resync_snapshot');
  const expired = reconnectOrchestratorService.expireReconnectWindow({
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId
  });
  assert.equal(expired.connectionState, 'disconnected');

  const staleOutcome = desyncDetectionService.reconcileIncomingEvent({
    lastAppliedVersion: 4,
    matchId: harness.fixture.matchId,
    playerId: harness.fixture.participantId,
    toVersion: 4
  });
  assert.equal(staleOutcome.ignoredAsStale, true);
  assert.equal(
    desyncDetectionService.classifyIncident(harness.fixture.matchId, harness.fixture.participantId).incident
      .persistentDesyncThresholdMs,
    3000
  );
  assert.equal(
    desyncDetectionService.resolveIncident({
      matchId: harness.fixture.matchId,
      playerId: harness.fixture.participantId
    }).resolutionOutcome,
    'resynced'
  );

  assert.equal(
    turnTimeoutOutcomeService.resolveOutcome({
      matchId: harness.fixture.matchId,
      playerId: harness.fixture.participantId,
      timerExpiredAt: '2026-03-25T18:00:30.000Z',
      turnIndex: 4,
      wasConnectedAtExpiry: false
    }).outcome,
    'turn_lost_on_timeout'
  );
});

test('UC-42 sync access control authorizes participants and rejects invalid sessions', async () => {
  const harness = createUc42SyncHarness();
  const { syncAccessControl } = harness.services;

  const successRequest = createMockRequest({
    headers: harness.fixture.registeredHeaders,
    method: 'GET',
    url: `/match/${harness.fixture.matchId}/sync`
  });
  successRequest.params = {
    matchId: harness.fixture.matchId
  };
  successRequest.query = {};

  await new Promise((resolve, reject) => {
    syncAccessControl.requireMatchSubscription()(successRequest, {}, (error) => {
      if (error) {
        reject(error);
        return;
      }

      resolve(null);
    });
  });
  assert.equal(successRequest.syncActor.accountId, harness.fixture.sessions.registered.accountId);

  const invalidRequest = createMockRequest({
    headers: harness.fixture.unauthorizedHeaders,
    method: 'GET',
    url: `/match/${harness.fixture.matchId}/sync`
  });
  invalidRequest.params = {
    matchId: harness.fixture.matchId
  };
  invalidRequest.query = {};

  await assert.rejects(
    new Promise((resolve, reject) => {
      syncAccessControl.requireMatchSubscription()(invalidRequest, {}, (error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(null);
      });
    }),
    /synchronization session is required/i
  );
});
