/* Purpose: Verify UC-28 provisional-entry contract payloads for ranked queue requests. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('POST ranked queue entry preserves provisional rating semantics in accepted responses', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingRatingStatusByAccountId: {
        'account-uc28-requester': 'provisional'
      }
    }
  });

  try {
    const response = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );
    const status = await getRankedMatchmakingRequest(
      harness.app,
      response.body.requestId,
      harness.headers.requester
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.ratingStatus, 'provisional');
    assert.equal(response.body.status, 'searching_initial_band');
    assert.equal(response.body.messageCode, 'RANKED_QUEUE_SEARCHING');

    assert.equal(status.status, 200);
    assert.equal(status.body.ratingStatus, 'provisional');
    assert.equal(status.body.preferredOpponentClass, 'provisional_preferred');
    assert.equal(Object.hasOwn(status.body, 'matchId'), true);
  } finally {
    await harness.close();
  }
});
