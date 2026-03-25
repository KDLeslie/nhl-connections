/* Purpose: Verify UC-40 role access aligns with participant and admin review requirements. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getOperationalSignals,
  getReliabilitySummary,
  postJoinMatchSession,
  postRealtimeMatchAction
} from '../../helpers/http.js';
import { createRealtimeMatchHarness } from '../../helpers/realtime-match-fixtures.js';

test('admin can review but cannot participate, while guest and registered participants can join and act', async () => {
  const harness = await createRealtimeMatchHarness();

  const adminSignals = await getOperationalSignals(
    harness.app,
    harness.matchId,
    '',
    harness.headers.admin()
  );
  const adminSummary = await getReliabilitySummary(
    harness.app,
    harness.matchId,
    harness.headers.admin()
  );
  const adminAction = await postRealtimeMatchAction(
    harness.app,
    harness.matchId,
    {
      actionId: 'admin-should-fail',
      expectedVersion: 0
    },
    harness.headers.admin()
  );
  const registeredJoin = await postJoinMatchSession(
    harness.app,
    harness.matchId,
    {},
    harness.headers.registered()
  );
  const guestJoin = await postJoinMatchSession(
    harness.app,
    harness.matchId,
    {},
    harness.headers.guest()
  );

  assert.equal(adminSignals.status, 200);
  assert.equal(adminSummary.status, 200);
  assert.equal(adminAction.status, 403);
  assert.equal(registeredJoin.status, 200);
  assert.equal(guestJoin.status, 200);
});
