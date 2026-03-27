/* Purpose: Automate the AT-43 acceptance suite for server-authoritative apply, rejection, and resync behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../helpers/uc43-authoritative-harness.js';

test('AT-43-01 and AT-43-06 accept valid actions only through the server and broadcast the update', async () => {
  const harness = await createUc43Harness();
  const subscriberEvents = [];
  const unsubscribe = harness.context.realtimeMatch.realtime.subscribeMatchUpdates.subscribe(
    harness.matchId,
    (event) => subscriberEvents.push(event)
  );

  const response = await harness.postAction({
    actionId: 'at43-valid',
    nextTurnOwnerParticipantId: 'participant-guest'
  }, harness.headers.registered());

  unsubscribe();
  assert.equal(response.status, 202);
  assert.equal(subscriberEvents.length, 1);
  assert.equal(subscriberEvents[0].eventType, 'authoritative_state_updated');
});

test('AT-43-02 blocks local-only mutation from becoming authoritative', async () => {
  const harness = await createUc43Harness();
  const localClone = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
    harness.matchId
  );
  localClone.state.turnOwnerParticipantId = 'participant-guest';

  assert.equal(
    harness.context.realtimeMatch.services.realtimeMatchService.getMatch(harness.matchId).state.turnOwnerParticipantId,
    'participant-host'
  );
});

test('AT-43-03, AT-43-04, AT-43-05, and AT-43-08 reject invalid, out-of-turn, and suspicious actions without partial updates', async () => {
  const harness = await createUc43Harness();
  const invalid = await harness.postAction({
    actionId: 'at43-invalid',
    payload: 'invalid'
  }, harness.headers.registered());
  const outOfTurn = await harness.postAction({
    actionId: 'at43-out-of-turn'
  }, harness.headers.guest());
  const suspicious = await harness.postAction({
    actionId: 'at43-suspicious',
    actorParticipantId: 'spoofed'
  }, harness.headers.registered());

  const currentState = harness.context.realtimeMatch.services.realtimeMatchService.getMatch(
    harness.matchId
  ).state;

  assert.equal(invalid.body.validationStatus, 'rejected_invalid');
  assert.equal(outOfTurn.body.validationStatus, 'rejected_out_of_turn');
  assert.equal(suspicious.body.validationStatus, 'rejected_suspicious');
  assert.equal(invalid.body.partialStateApplied, false);
  assert.equal(currentState.stateVersion, 0);
});

test('AT-43-07 preserves authoritative state through disconnect and reconnect resync', async () => {
  const harness = await createUc43Harness();

  await harness.postAction({
    actionId: 'at43-disconnect',
    nextTurnOwnerParticipantId: 'participant-guest'
  }, harness.headers.registered());
  harness.context.realtimeMatch.services.realtimeMatchService.markParticipantDisconnected({
    matchId: harness.matchId,
    participantId: 'participant-guest',
    unsynchronized: true
  });

  const response = await harness.postResync({}, harness.headers.guest());

  assert.equal(response.body.resyncRequired, true);
  assert.equal(response.body.authoritativeStateSnapshot.stateVersion, 1);
  assert.equal(response.body.clientSyncState, 'in_sync');
});
