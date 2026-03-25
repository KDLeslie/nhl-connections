/* Purpose: Verify UC-40 rejoin remains allowed only before timer-loss finalization. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postRealtimeMatchResync } from '../../helpers/http.js';

test('timer loss prevents later rejoin from reversing the outcome', async () => {
  const harness = await createRealtimeMatchHarness();
  const service = harness.context.realtimeMatch.services.realtimeMatchService;
  service.markParticipantDisconnected({
    matchId: harness.matchId,
    participantId: 'participant-guest'
  });

  const allowedBeforeLoss = await postRealtimeMatchResync(
    harness.app,
    harness.matchId,
    {},
    harness.headers.guest()
  );
  service.applyTimerLoss({
    matchId: harness.matchId,
    participantId: 'participant-guest'
  });
  const rejectedAfterLoss = await postRealtimeMatchResync(
    harness.app,
    harness.matchId,
    {},
    harness.headers.guest()
  );

  assert.equal(allowedBeforeLoss.status, 200);
  assert.equal(rejectedAfterLoss.status, 409);
});
