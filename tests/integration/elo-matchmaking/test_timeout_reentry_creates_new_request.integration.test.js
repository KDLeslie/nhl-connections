/* Purpose: Verify post-timeout re-entry creates a fresh ranked request and resets to initial search state. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('timed-out re-entry generates a new request id and restarts from the initial search band', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 75,
        expansionIntervalSeconds: 5,
        initialBandValue: 20,
        timeoutSeconds: 5
      }
    }
  });

  try {
    const firstRequest = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    harness.control.advanceSeconds(6);
    const firstStatus = await getRankedMatchmakingRequest(
      harness.app,
      firstRequest.body.requestId,
      harness.headers.requester
    );
    assert.equal(firstStatus.body.status, 'timed_out');

    const secondRequest = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    assert.equal(secondRequest.status, 202);
    assert.notEqual(secondRequest.body.requestId, firstRequest.body.requestId);
    assert.equal(secondRequest.body.status, 'searching_initial_band');
    assert.equal(secondRequest.body.activeBandState, 'initial');
  } finally {
    await harness.close();
  }
});
