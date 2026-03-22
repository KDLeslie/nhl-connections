/* Purpose: Verify ineligible ranked queue callers are denied without creating requests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRankedMatchmakingRequest } from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('ranked queue entry denies guest, admin, and missing-session callers', async () => {
  const harness = await createUc28Harness();

  try {
    const guestDenied = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.guest
    );
    const adminDenied = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.admin
    );
    const missingSessionDenied = await postRankedMatchmakingRequest(harness.app, {
      mode: 'ranked_head_to_head'
    });

    for (const denied of [guestDenied, adminDenied, missingSessionDenied]) {
      assert.equal(denied.status, 403);
      assert.equal(denied.body.errorCode, 'RANKED_MATCHMAKING_FORBIDDEN');
      assert.equal(denied.body.queueRequestCreated, false);
    }

    const requests = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository.listAllRequests();
    assert.equal(requests.length, 0);
  } finally {
    await harness.close();
  }
});
