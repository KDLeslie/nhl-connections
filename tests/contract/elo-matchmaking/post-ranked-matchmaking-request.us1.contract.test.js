/* Purpose: Validate UC-28 ranked queue entry contract outcomes for accepted and denied callers. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRankedMatchmakingRequest } from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('POST /api/matchmaking/ranked/requests accepts registered callers and deduplicates active requests', async () => {
  const harness = await createUc28Harness();

  try {
    const accepted = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );
    const duplicate = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    assert.equal(accepted.status, 202);
    assert.equal(accepted.body.requestId.length > 0, true);
    assert.equal(accepted.body.status, 'searching_initial_band');
    assert.equal(accepted.body.ratingStatus, 'established');
    assert.equal(accepted.body.activeBandState, 'initial');
    assert.equal(accepted.body.messageCode, 'RANKED_QUEUE_SEARCHING');

    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.requestId, accepted.body.requestId);
    assert.equal(typeof duplicate.body.waitProgressSeconds, 'number');
    assert.equal(typeof duplicate.body.timeoutAt, 'string');
  } finally {
    await harness.close();
  }
});

test('POST /api/matchmaking/ranked/requests rejects guest, admin, and unauthenticated callers', async () => {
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
    const unauthenticatedDenied = await postRankedMatchmakingRequest(harness.app, {
      mode: 'ranked_head_to_head'
    });

    for (const response of [guestDenied, adminDenied, unauthenticatedDenied]) {
      assert.equal(response.status, 403);
      assert.equal(response.body.errorCode, 'RANKED_MATCHMAKING_FORBIDDEN');
      assert.equal(response.body.queueRequestCreated, false);
      assert.equal(typeof response.body.message, 'string');
    }
  } finally {
    await harness.close();
  }
});
