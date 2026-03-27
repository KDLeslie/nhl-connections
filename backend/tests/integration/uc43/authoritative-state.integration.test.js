/* Purpose: Verify UC-43 authoritative apply, rejection stability, replay expiry, resync, and audit hygiene end to end. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('valid actions apply authoritative state and broadcast convergence to subscribers', async () => {
  const harness = await createUc43Harness();
  const observed = [];
  const unsubscribeA = harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
    harness.matchId,
    (event) => observed.push(['a', event])
  );
  const unsubscribeB = harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
    harness.matchId,
    (event) => observed.push(['b', event])
  );

  const response = await harness.postAction({
    actionId: 'valid-action',
    nextTurnOwnerParticipantId: 'participant-guest',
    payload: {
      toPlayerId: 'player-2'
    },
    scores: {
      host: 1
    },
    timerRemainingMs: 22000
  }, harness.headers.registered());

  unsubscribeA();
  unsubscribeB();

  assert.equal(response.status, 202);
  assert.equal(observed.length, 2);
  assert.equal(observed[0][1].eventType, 'authoritative_state_updated');
  assert.equal(
    harness.context.realtimeMatch.services.realtimeMatchService.getMatch(harness.matchId).state.scores.host,
    1
  );
});

test('invalid and suspicious actions preserve stable authoritative state and unaffected clients', async () => {
  const harness = await createUc43Harness();
  const initialState = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
    harness.matchId
  ).state;
  const observed = [];
  const unsubscribe = harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
    harness.matchId,
    (event) => observed.push(event)
  );

  const invalidResponse = await harness.postAction({
    actionId: 'invalid-action',
    payload: 'invalid'
  }, harness.headers.registered());
  const suspiciousResponse = await harness.postAction({
    actionId: 'suspicious-action',
    payload: {
      authorization: 'top-secret',
      forceSuspicious: true
    }
  }, harness.headers.registered());

  unsubscribe();

  const currentState = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
    harness.matchId
  ).state;
  const feed = await harness.getSuspiciousAuditFeed(harness.headers.admin());

  assert.equal(invalidResponse.body.partialStateApplied, false);
  assert.equal(suspiciousResponse.body.validationStatus, 'rejected_suspicious');
  assert.deepEqual(currentState, initialState);
  assert.equal(observed.length, 0);
  assert.equal(feed.body.records[0].payload.payload.authorization, '[REDACTED]');
});

test('duplicate submissions outside the replay window are re-evaluated against the new authoritative state', async () => {
  const harness = await createUc43Harness();
  const payload = {
    actionId: 'replay-seed',
    nextTurnOwnerParticipantId: 'participant-guest',
    payload: {
      toPlayerId: 'player-2'
    }
  };

  const firstResponse = await harness.postAction(payload, harness.headers.registered());
  harness.clock.advanceByMilliseconds(101);
  const secondResponse = await harness.postAction(payload, harness.headers.registered());

  assert.equal(firstResponse.status, 202);
  assert.equal(secondResponse.status, 422);
  assert.notEqual(secondResponse.body.validationStatus, 'rejected_replay');
});

test('disconnect continuity, resync snapshots, and deterministic timeout outcomes remain server authoritative', async () => {
  const harness = await createUc43Harness();

  await harness.postAction({
    actionId: 'disconnect-seed',
    nextTurnOwnerParticipantId: 'participant-guest',
    payload: {
      toPlayerId: 'player-2'
    }
  }, harness.headers.registered());
  harness.context.realtimeMatch.services.realtimeMatchService.markParticipantDisconnected({
    matchId: harness.matchId,
    participantId: 'participant-guest',
    unsynchronized: true
  });

  const resyncResponse = await harness.postResync({}, harness.headers.guest());
  const timeoutOutcome = harness.context.realtimeMatch.services.realtimeMatchService.resolveDisconnectTimeout({
    matchId: harness.matchId,
    participantId: 'participant-guest',
    withinTimeoutWindow: false
  });

  assert.equal(resyncResponse.body.authoritativeStateSnapshot.stateVersion, 1);
  assert.equal(timeoutOutcome.outcome, 'player_timeout_forfeit');
  assert.equal(
    harness.context.realtimeMatch.services.realtimeMatchService.getMatch(harness.matchId).state.phase,
    'timeout_resolved'
  );
});

test('UC-43 data-boundary ownership remains split across runtime state, SQLite-backed sessions, and graph validation', async () => {
  const harness = await createUc43Harness();

  const stateBefore = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
    harness.matchId
  ).state.stateVersion;
  await harness.postAction({
    actionId: 'boundary-action',
    payload: {
      toPlayerId: 'player-2'
    }
  }, harness.headers.registered());

  const stateAfter = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
    harness.matchId
  ).state.stateVersion;
  const registeredSession = harness.context.models.authenticatedSessionModel.findById('uc40-host-session');
  const graphQuery = harness.context.graph.queryService.queryRelationship({
    playerAId: 'missing-a',
    playerBId: 'missing-b'
  });

  assert.equal(stateBefore, 0);
  assert.equal(stateAfter, 1);
  assert.equal(registeredSession.accountId.startsWith('account-'), true);
  assert.equal(graphQuery.relationshipFound, false);
});
