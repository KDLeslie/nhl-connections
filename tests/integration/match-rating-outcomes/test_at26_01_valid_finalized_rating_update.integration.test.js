/* Purpose: Verify AT-26-01 valid finalized rating updates and self-only retrieval. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getCompetitiveRating,
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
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

test('AT-26-01 applies outcome-driven ELO updates and returns self-only finalized outcomes', async () => {
  const harness = await createUc26Harness({
    playerOneElo: 1600,
    playerTwoElo: 1400
  });

  try {
    const initialPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const initialPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );
    const initialNonParticipant = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.nonParticipant.accountId
    );

    const processingResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    assert.equal(processingResponse.status, 200);
    assert.equal(processingResponse.body.processingStatus, 'completed');

    const expected = calculateResult({
      winnerRating: initialPlayerOne.eloRating,
      loserRating: initialPlayerTwo.eloRating
    });

    const updatedPlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const updatedPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );
    const updatedNonParticipant = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.nonParticipant.accountId
    );

    assert.equal(updatedPlayerOne.eloRating, expected.winnerRating);
    assert.equal(updatedPlayerTwo.eloRating, expected.loserRating);
    assert.equal(updatedNonParticipant.eloRating, initialNonParticipant.eloRating);

    const playerOneCompetitiveRating = await getCompetitiveRating(
      harness.app,
      harness.playerOneHeaders
    );
    assert.equal(playerOneCompetitiveRating.status, 200);
    assert.equal(playerOneCompetitiveRating.body.eloRating, expected.winnerRating);

    const playerOneOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );
    const playerTwoOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerTwoHeaders
    );

    assert.equal(playerOneOutcome.status, 200);
    assert.equal(playerOneOutcome.body.outcomeStatus, 'finalized');
    assert.equal(playerOneOutcome.body.ratingDelta, expected.winnerDelta);
    assert.equal(playerOneOutcome.body.updatedEloRating, expected.winnerRating);
    assert.equal(playerOneOutcome.body.visibleScope, 'self_only');

    assert.equal(playerTwoOutcome.status, 200);
    assert.equal(playerTwoOutcome.body.outcomeStatus, 'finalized');
    assert.equal(playerTwoOutcome.body.ratingDelta, expected.loserDelta);
    assert.equal(playerTwoOutcome.body.updatedEloRating, expected.loserRating);
    assert.equal(playerTwoOutcome.body.visibleScope, 'self_only');

    const nonParticipantOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.nonParticipantHeaders
    );
    assert.equal(nonParticipantOutcome.status, 403);
    assert.equal(nonParticipantOutcome.body.errorCode, 'MATCH_RATING_OUTCOME_FORBIDDEN');
  } finally {
    await harness.close();
  }
});
