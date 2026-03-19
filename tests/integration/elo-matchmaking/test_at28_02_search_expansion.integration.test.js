/* Purpose: Verify AT-28-02 queue widening reaches expanded search before assigning a newly eligible opponent. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('AT-28-02 widens search when no initial opponent fits and then matches under expanded policy', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingRatingValueByAccountId: {
        'account-uc28-established-fallback': 1480,
        'account-uc28-requester': 1400
      },
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 80,
        expansionIntervalSeconds: 5,
        initialBandValue: 20,
        timeoutSeconds: 30
      }
    }
  });

  try {
    const requesterEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    const initialStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );
    assert.equal(initialStatus.body.status, 'searching_initial_band');

    harness.control.advanceSeconds(6);
    const expandedStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );
    assert.equal(expandedStatus.body.status, 'searching_expanded_band');
    assert.equal(expandedStatus.body.activeBandState, 'expanded');

    await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.establishedFallback
    );

    const matchedStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );

    assert.equal(matchedStatus.body.status, 'matched');
    assert.equal(typeof matchedStatus.body.matchId, 'string');
  } finally {
    await harness.close();
  }
});
