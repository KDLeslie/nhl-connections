/* Purpose: Verify UC-26 provisional policy labeling in finalized outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('finalized outcomes label provisional participants without exposing opponent data', async () => {
  const harness = await createUc26Harness({
    testControls: {
      provisionalAccountIds: {
        'account-uc26-bravo': true
      }
    }
  });

  try {
    const response = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.processingStatus, 'completed');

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
    assert.equal(standardOutcome.body.outcomeStatus, 'finalized');
    assert.equal(standardOutcome.body.policyLabel, 'standard');

    assert.equal(provisionalOutcome.status, 200);
    assert.equal(provisionalOutcome.body.outcomeStatus, 'finalized');
    assert.equal(provisionalOutcome.body.policyLabel, 'provisional');
  } finally {
    await harness.close();
  }
});
