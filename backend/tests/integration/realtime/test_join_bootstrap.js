/* Purpose: Verify UC-40 first-time join bootstrap returns the current authoritative state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';
import { postJoinMatchSession, postRealtimeMatchAction } from '../../helpers/http.js';

test('join-session bootstrap returns the current state snapshot for first-time joins', async () => {
  const harness = await createRealtimeMatchHarness();
  await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'bootstrap-state',
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest'
    },
    harness.headers.registered()
  );

  const response = await postJoinMatchSession(
    harness.app,
    harness.matchId,
    {},
    harness.headers.guest()
  );

  assert.equal(response.status, 200);
  assert.equal(response.body.authoritativeState.stateVersion, 1);
});
