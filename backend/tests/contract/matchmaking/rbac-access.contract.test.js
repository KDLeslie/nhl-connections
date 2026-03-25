/* Purpose: Verify UC-41 role-based access control on player-owned and admin-only matchmaking endpoints. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchmakingOperationalSummary,
  getMatchmakingPolicyProfile,
  getMatchmakingRequest,
  postMatchmakingRequest
} from '../../helpers/http.js';
import { createMatchmakingHarness } from '../../helpers/matchmaking-harness.js';

test('non-admin callers cannot read admin-only matchmaking endpoints', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const profile = await getMatchmakingPolicyProfile(
      harness.server.baseUrl,
      harness.registeredHeaders
    );
    const summary = await getMatchmakingOperationalSummary(
      harness.server.baseUrl,
      harness.guestHeaders
    );

    assert.equal(profile.status, 403);
    assert.equal(summary.status, 403);
  } finally {
    await harness.close();
  }
});

test('players cannot read another player request status', async () => {
  const harness = await createMatchmakingHarness();

  try {
    const created = await postMatchmakingRequest(harness.server.baseUrl, {}, harness.registeredHeaders);
    const forbidden = await getMatchmakingRequest(
      harness.server.baseUrl,
      created.body.requestId,
      harness.opponentHeaders
    );

    assert.equal(forbidden.status, 403);
    assert.equal(forbidden.body.errorCode, 'MATCHMAKING_FORBIDDEN');
  } finally {
    await harness.close();
  }
});
