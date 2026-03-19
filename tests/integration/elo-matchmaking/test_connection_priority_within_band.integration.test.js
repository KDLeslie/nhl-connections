/* Purpose: Verify connection-priority and tied-quality ELO tie-break behavior inside the active band. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  postRankedMatchmakingRequest
} from '../../../backend/tests/helpers/http.js';
import { createUc28Harness } from '../../helpers/uc28-test-harness.js';

function findAttemptPair(attempts, leftRequestId, rightRequestId) {
  return attempts.find(
    (attempt) =>
      (attempt.requestId === leftRequestId && attempt.opponentRequestId === rightRequestId) ||
      (attempt.requestId === rightRequestId && attempt.opponentRequestId === leftRequestId)
  );
}

async function runPriorityScenario({ lowConnectionQuality, highConnectionQuality }) {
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
      quality: highConnectionQuality,
      rightAccountId: harness.accounts.candidateHighConnection.accountId
    });
    harness.control.setConnectionQuality({
      leftAccountId: harness.accounts.requester.accountId,
      quality: lowConnectionQuality,
      rightAccountId: harness.accounts.candidateLowConnection.accountId
    });

    const high = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateHighConnection
    );
    const low = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.candidateLowConnection
    );
    const requester = await postRankedMatchmakingRequest(
      harness.app,
      {
        mode: 'ranked_head_to_head'
      },
      harness.headers.requester
    );

    const attempts = harness.context.rankedMatchmaking.repositories.rankedMatchmakingRepository
      .listAssignmentAttempts()
      .filter((attempt) => attempt.attemptState === 'match_created');

    return {
      highRequestId: high.body.requestId,
      lowRequestId: low.body.requestId,
      requesterRequestId: requester.body.requestId,
      attempts
    };
  } finally {
    await harness.close();
  }
}

test('connection quality ranks higher than ELO closeness when both candidates are in-band', async () => {
  const result = await runPriorityScenario({
    highConnectionQuality: 80,
    lowConnectionQuality: 40
  });

  assert.equal(result.attempts.length, 1);
  assert.equal(
    Boolean(
      findAttemptPair(result.attempts, result.requesterRequestId, result.highRequestId)
    ),
    true
  );
});

test('equal top connection quality falls back to the smallest ELO difference', async () => {
  const result = await runPriorityScenario({
    highConnectionQuality: 70,
    lowConnectionQuality: 70
  });

  assert.equal(result.attempts.length, 1);
  assert.equal(
    Boolean(
      findAttemptPair(result.attempts, result.requesterRequestId, result.lowRequestId)
    ),
    true
  );
});
