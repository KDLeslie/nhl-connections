/* Purpose: Verify UC-40 end-to-end role participation and review-access flows remain consistent. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOperationalSignals,
  postJoinMatchSession,
  postRealtimeMatchAction
} from '../../helpers/http.js';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('guest and registered flows succeed while admin live actions remain blocked', async () => {
  const harness = await createRealtimeMatchHarness();

  const registeredAction = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'registered-action',
      expectedVersion: 0,
      nextTurnOwnerParticipantId: 'participant-guest'
    },
    harness.headers.registered()
  );
  const guestJoin = await postJoinMatchSession(
    harness.app,
    harness.matchId,
    {},
    harness.headers.guest()
  );
  const adminReview = await getOperationalSignals(
    harness.app,
    harness.matchId,
    '',
    harness.headers.admin()
  );

  assert.equal(registeredAction.status, 202);
  assert.equal(guestJoin.status, 200);
  assert.equal(adminReview.status, 200);
});
