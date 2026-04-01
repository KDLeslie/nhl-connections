/* Purpose: Verify AT-26-02 invalidation hold and mid-processing neutralization behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('invalidated results withhold final outcomes and neutralize mid-processing updates', async () => {
  const harness = await createUc26Harness();

  try {
    const initialPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const initialPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );

    const invalidatedResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        resultStatus: 'invalidated'
      }),
      harness.systemHeaders
    );

    assert.equal(invalidatedResponse.status, 202);
    assert.equal(invalidatedResponse.body.processingStatus, 'held_for_adjudication');

    const pendingOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );

    assert.equal(pendingOutcome.status, 200);
    assert.equal(pendingOutcome.body.outcomeStatus, 'under_adjudication');
    assert.equal(pendingOutcome.body.pendingReason, 'adjudication_hold');

    const afterInvalidatedPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const afterInvalidatedPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );
    assert.equal(afterInvalidatedPlayerOne.eloRating, initialPlayerOne.eloRating);
    assert.equal(afterInvalidatedPlayerTwo.eloRating, initialPlayerTwo.eloRating);

    const finalizedResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId,
        resultStatus: 'finalized_valid'
      }),
      harness.systemHeaders
    );

    assert.equal(finalizedResponse.status, 200);

    const midInvalidationResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        resultStatus: 'invalidated'
      }),
      harness.systemHeaders
    );

    assert.equal(midInvalidationResponse.status, 202);
    assert.equal(midInvalidationResponse.body.processingStatus, 'held_for_adjudication');

    const neutralizedPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const neutralizedPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );

    assert.equal(neutralizedPlayerOne.eloRating, initialPlayerOne.eloRating);
    assert.equal(neutralizedPlayerTwo.eloRating, initialPlayerTwo.eloRating);
  } finally {
    await harness.close();
  }
});
