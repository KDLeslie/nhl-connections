/* Purpose: Verify adjudication hold resumes to finalized processing without duplication. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('adjudication holds resume to finalized outcomes', async () => {
  const harness = await createUc26Harness();

  try {
    const holdResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        resultStatus: 'under_adjudication'
      }),
      harness.systemHeaders
    );

    assert.equal(holdResponse.status, 202);
    assert.equal(holdResponse.body.processingStatus, 'held_for_adjudication');

    const heldOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );
    assert.equal(heldOutcome.status, 200);
    assert.equal(heldOutcome.body.outcomeStatus, 'under_adjudication');

    const resumeResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        resultStatus: 'finalized_valid',
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    assert.equal(resumeResponse.status, 200);
    assert.equal(resumeResponse.body.processingStatus, 'completed');

    const finalizedOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );
    assert.equal(finalizedOutcome.body.outcomeStatus, 'finalized');
  } finally {
    await harness.close();
  }
});
