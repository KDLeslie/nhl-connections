/* Purpose: Verify duplicate UC-26 match rating processing does not apply twice. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchRatingOutcomeProcess } from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

const ELO_K_FACTOR = 32;

function calculateExpectedScore(playerRating, opponentRating) {
  return 1 / (1 + (10 ** ((opponentRating - playerRating) / 400)));
}

function calculateDelta({ playerRating, opponentRating, score }) {
  const expected = calculateExpectedScore(playerRating, opponentRating);
  return Math.round(ELO_K_FACTOR * (score - expected));
}

function calculateResult({ winnerRating, loserRating }) {
  const winnerDelta = calculateDelta({
    playerRating: winnerRating,
    opponentRating: loserRating,
    score: 1
  });
  const loserDelta = calculateDelta({
    playerRating: loserRating,
    opponentRating: winnerRating,
    score: 0
  });

  return {
    winnerDelta,
    winnerRating: Math.max(0, Math.round(winnerRating + winnerDelta)),
    loserDelta,
    loserRating: Math.max(0, Math.round(loserRating + loserDelta))
  };
}

test('duplicate processing for the same finalized match does not apply ELO changes twice', async () => {
  const harness = await createUc26Harness({
    playerOneElo: 1550,
    playerTwoElo: 1450
  });

  try {
    const initialPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const initialPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );

    const expected = calculateResult({
      winnerRating: initialPlayerOne.eloRating,
      loserRating: initialPlayerTwo.eloRating
    });

    const firstResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    const afterFirst = {
      playerOne: harness.context.models.playerCompetitiveProfileModel.findByAccountId(
        harness.playerOne.accountId
      ),
      playerTwo: harness.context.models.playerCompetitiveProfileModel.findByAccountId(
        harness.playerTwo.accountId
      )
    };

    const secondResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    const afterSecond = {
      playerOne: harness.context.models.playerCompetitiveProfileModel.findByAccountId(
        harness.playerOne.accountId
      ),
      playerTwo: harness.context.models.playerCompetitiveProfileModel.findByAccountId(
        harness.playerTwo.accountId
      )
    };

    assert.equal(firstResponse.status, 200);
    assert.equal(firstResponse.body.processingStatus, 'completed');
    assert.equal(secondResponse.status, 200);
    assert.equal(secondResponse.body.processingStatus, 'completed');

    assert.equal(afterFirst.playerOne.eloRating, expected.winnerRating);
    assert.equal(afterFirst.playerTwo.eloRating, expected.loserRating);
    assert.equal(afterSecond.playerOne.eloRating, expected.winnerRating);
    assert.equal(afterSecond.playerTwo.eloRating, expected.loserRating);
  } finally {
    await harness.close();
  }
});
