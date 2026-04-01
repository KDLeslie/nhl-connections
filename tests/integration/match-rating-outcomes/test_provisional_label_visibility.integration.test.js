/* Purpose: Verify provisional labeling is self-only and does not leak opponent outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('provisional participants see provisional labels while opponents see standard labels', async () => {
  const harness = await createUc26Harness({
    testControls: {
      provisionalAccountIds: {
        'account-uc26-bravo': true
      }
    }
  });

  try {
    await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    const standardOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );
    const provisionalOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerTwoHeaders
    );

    assert.equal(standardOutcome.status, 200);
    assert.equal(standardOutcome.body.policyLabel, 'standard');
    assert.equal(standardOutcome.body.visibleScope, 'self_only');

    assert.equal(provisionalOutcome.status, 200);
    assert.equal(provisionalOutcome.body.policyLabel, 'provisional');
    assert.equal(provisionalOutcome.body.visibleScope, 'self_only');
  } finally {
    await harness.close();
  }
});
