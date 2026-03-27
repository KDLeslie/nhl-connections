/* Purpose: Verify the UC-43 accepted-action response contract and authoritative broadcast shape. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createUc43Harness } from '../../helpers/uc43-authoritative-harness.js';

test('accepted action responses expose authoritative broadcast completion', async () => {
  const harness = await createUc43Harness();

  const response = await harness.postAction({
    actionId: 'accepted-action',
    nextTurnOwnerParticipantId: 'participant-guest',
    payload: {
      toPlayerId: 'player-2'
    },
    timerRemainingMs: 24000
  }, harness.headers.registered());

  assert.equal(response.status, 202);
  assert.equal(response.body.validationStatus, 'accepted');
  assert.equal(response.body.authoritativeStateBroadcasted, true);
  assert.equal(response.body.stateVersion, 1);

  const events = harness.context.realtimeMatch.services.realtimeMatchService.listPublishedEvents(
    harness.matchId
  );
  assert.equal(events[0].eventType, 'authoritative_state_updated');
  assert.equal(events[0].payload.stateVersion, 1);
  assert.equal(events[0].payload.state.turnOwnerParticipantId, 'participant-guest');
});

