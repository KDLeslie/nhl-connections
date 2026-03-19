/* Purpose: Verify timed-out ranked requests end without forcing an out-of-policy match. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('timed-out requests return no-match outcomes and never create forced assignments', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 100,
        expansionIntervalSeconds: 5,
        initialBandValue: 20,
        timeoutSeconds: 5
      }
    }
  });

  try {
    const queued = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    harness.control.advanceSeconds(6);
    const timedOut = await getRankedMatchmakingRequest(
      harness.app,
      queued.body.requestId,
      harness.headers.requester
    );

    assert.equal(timedOut.status, 200);
    assert.equal(timedOut.body.status, 'timed_out');
    assert.equal(timedOut.body.messageCode, 'RANKED_QUEUE_NO_MATCH_FOUND');
    assert.equal(timedOut.body.matchId, null);

    const createdAssignments = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository
      .listAssignmentAttempts()
      .filter((attempt) => attempt.attemptState === 'match_created');
    assert.equal(createdAssignments.length, 0);
  } finally {
    await harness.close();
  }
});
