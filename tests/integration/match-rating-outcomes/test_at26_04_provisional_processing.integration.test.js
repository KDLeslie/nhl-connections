/* Purpose: Verify AT-26-04 mixed provisional and established participant processing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

const STANDARD_K_FACTOR = 32;
const PROVISIONAL_K_FACTOR = 48;

function calculateExpectedScore(playerRating, opponentRating) {
  return 1 / (1 + (10 ** ((opponentRating - playerRating) / 400)));
}

function calculateDelta({ playerRating, opponentRating, score, kFactor }) {
  const expected = calculateExpectedScore(playerRating, opponentRating);
  return Math.round(kFactor * (score - expected));
}

test('mixed provisional and established participants receive policy-specific deltas', async () => {
  const harness = await createUc26Harness({
    playerOneElo: 1580,
    playerTwoElo: 1420,
    testControls: {
      provisionalAccountIds: {
        'account-uc26-bravo': true
      }
    }
  });

  try {
    const initialPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const initialPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );

    const response = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    assert.equal(response.status, 200);

    const expectedStandardDelta = calculateDelta({
      playerRating: initialPlayerOne.eloRating,
      opponentRating: initialPlayerTwo.eloRating,
      score: 1,
      kFactor: STANDARD_K_FACTOR
    });
    const expectedProvisionalDelta = calculateDelta({
      playerRating: initialPlayerTwo.eloRating,
      opponentRating: initialPlayerOne.eloRating,
      score: 0,
      kFactor: PROVISIONAL_K_FACTOR
    });

    const updatedPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const updatedPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );

    assert.equal(updatedPlayerOne.eloRating, Math.round(initialPlayerOne.eloRating + expectedStandardDelta));
    assert.equal(updatedPlayerTwo.eloRating, Math.round(initialPlayerTwo.eloRating + expectedProvisionalDelta));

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

    assert.equal(standardOutcome.body.policyLabel, 'standard');
    assert.equal(standardOutcome.body.ratingDelta, expectedStandardDelta);
    assert.equal(provisionalOutcome.body.policyLabel, 'provisional');
    assert.equal(provisionalOutcome.body.ratingDelta, expectedProvisionalDelta);
  } finally {
    await harness.close();
  }
});
