/* Purpose: Verify provisional queue requests can fall back to established opponents when policy allows it. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postRankedMatchmakingRequest } from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

function includesPair(attempt, leftRequestId, rightRequestId) {
  return (
    (attempt.requestId === leftRequestId && attempt.opponentRequestId === rightRequestId) ||
    (attempt.requestId === rightRequestId && attempt.opponentRequestId === leftRequestId)
  );
}

test('provisional requests match established opponents only when provisional fallback policy allows it', async () => {
  const harness = await createUc28Harness({
    testControls: {
      rankedMatchmakingRatingStatusByAccountId: {
        'account-uc28-requester': 'provisional'
      },
      rankedMatchmakingSearchConfig: {
        allowEstablishedFallback: true,
        expansionBandStep: 100,
        expansionIntervalSeconds: 10,
        initialBandValue: 100,
        timeoutSeconds: 45
      }
    }
  });

  try {
    const establishedOpponent = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.establishedFallback
    );
    const provisionalRequester = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    const createdAttempts = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository
      .listAssignmentAttempts()
      .filter((attempt) => attempt.attemptState === 'match_created');

    assert.equal(createdAttempts.length, 1);
    assert.equal(
      includesPair(
        createdAttempts[0],
        provisionalRequester.body.requestId,
        establishedOpponent.body.requestId
      ),
      true
    );
  } finally {
    await harness.close();
  }
});
