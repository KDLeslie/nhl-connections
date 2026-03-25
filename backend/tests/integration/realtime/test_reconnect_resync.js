/* Purpose: Verify UC-40 reconnect and resync flows return the current authoritative snapshot. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchAction, postRealtimeMatchResync } from '../../helpers/http.js';

test('reconnecting participant receives current authoritative state on resync', async () => {
  const harness = await createRealtimeMatchHarness();
  await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'action-before-resync',
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest'
    },
    harness.headers.registered()
  );
  harness.context.realtimeMatch.services.realtimeMatchService.markParticipantDisconnected({
    matchId: harness.matchId,
    participantId: 'participant-guest'
  });

  const response = await postRealtimeMatchResync(
    harness.app,
    harness.matchId,
    {
      resyncDelayMs: 1800
    },
    harness.headers.guest()
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.authoritativeState.stateVersion, 1);
  assert.equal(response.body.authoritativeState.turnOwnerParticipantId, 'participant-guest');
});
