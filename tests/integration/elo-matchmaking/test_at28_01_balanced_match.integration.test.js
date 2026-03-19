/* Purpose: Verify AT-28-01 balanced ranked matching chooses the best in-band connection candidate. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getRankedMatchmakingRequest,
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

function includesPair(attempt, leftRequestId, rightRequestId) {
  return (
    (attempt.requestId === leftRequestId && attempt.opponentRequestId === rightRequestId) ||
    (attempt.requestId === rightRequestId && attempt.opponentRequestId === leftRequestId)
  );
}

test('AT-28-01 selects an in-band opponent using connection-priority and creates one match assignment', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingRatingValueByAccountId: {
        'account-uc28-high-connection': 1420,
        'account-uc28-low-connection': 1385,
        'account-uc28-requester': 1400
      },
      rankedMatchmakingSearchConfig: {
        expansionBandStep: 100,
        expansionIntervalSeconds: 15,
        initialBandValue: 30,
        timeoutSeconds: 45
      }
    }
  });

  try {
    harness.control.setConnectionQuality({
      leftAccountId: harness.accounts.requester.accountId,
      quality: 95,
      rightAccountId: harness.accounts.candidateHighConnection.accountId
    });
    harness.control.setConnectionQuality({
      leftAccountId: harness.accounts.requester.accountId,
      quality: 40,
      rightAccountId: harness.accounts.candidateLowConnection.accountId
    });

    const highEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateHighConnection
    );
    const lowEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateLowConnection
    );
    const requesterEntry = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    const requesterStatus = await getRankedMatchmakingRequest(
      harness.app,
      requesterEntry.body.requestId,
      harness.headers.requester
    );

    assert.equal(requesterStatus.status, 200);
    assert.equal(requesterStatus.body.status, 'matched');
    assert.equal(typeof requesterStatus.body.matchId, 'string');

    const attempts = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository
      .listAssignmentAttempts()
      .filter((attempt) => attempt.attemptState === 'match_created');

    assert.equal(attempts.length, 1);
    assert.equal(
      includesPair(attempts[0], requesterEntry.body.requestId, highEntry.body.requestId),
      true
    );
    assert.equal(
      includesPair(attempts[0], requesterEntry.body.requestId, lowEntry.body.requestId),
      false
    );
  } finally {
    await harness.close();
  }
});
