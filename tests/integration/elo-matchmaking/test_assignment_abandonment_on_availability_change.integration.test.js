/* Purpose: Verify assignment attempts are abandoned when selected players become unavailable before match creation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

test('assignment attempts are abandoned and requests resume searching when availability changes', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingUnavailablePlayerIds: {
        'account:account-uc28-high-connection': true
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
    await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateHighConnection
    );

    const requesterStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );

    assert.equal(requesterStatus.status, 200);
    assert.notEqual(requesterStatus.body.status, 'matched');

    const attempts = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository
      .listAssignmentAttempts()
      .filter((attempt) => attempt.requestId === requesterEntry.body.requestId);

    assert.equal(attempts.some((attempt) => attempt.attemptState === 'abandoned'), true);
    assert.equal(
      attempts.some((attempt) => attempt.failureReason === 'player_became_unavailable'),
      true
    );
  } finally {
    await harness.close();
  }
});
