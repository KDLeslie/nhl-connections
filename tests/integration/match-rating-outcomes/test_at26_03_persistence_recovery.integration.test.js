/* Purpose: Verify AT-26-03 persistence failure and recovery behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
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

test('persistence failures surface pending outcomes and recover without duplication', async () => {
  const harness = await createUc26Harness({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: {
        'account-uc26-bravo': 1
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
    const expected = calculateResult({
      winnerRating: initialPlayerOne.eloRating,
      loserRating: initialPlayerTwo.eloRating
    });

    const pendingResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    assert.equal(pendingResponse.status, 202);
    assert.equal(pendingResponse.body.processingStatus, 'pending_persistence');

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

    assert.equal(playerOneOutcome.body.outcomeStatus, 'finalized');
    assert.equal(playerTwoOutcome.body.outcomeStatus, 'pending');
    assert.equal(playerTwoOutcome.body.pendingReason, 'persistence_retry');

    const afterFailurePlayerOne = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerOne.accountId
    );
    const afterFailurePlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );

    assert.equal(afterFailurePlayerOne.eloRating, expected.winnerRating);
    assert.equal(afterFailurePlayerTwo.eloRating, initialPlayerTwo.eloRating);

    const recoveryResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        winnerAccountId: harness.playerOne.accountId
      }),
      harness.systemHeaders
    );

    assert.equal(recoveryResponse.status, 200);

    const recoveredPlayerTwo = harness.context.models.playerCompetitiveProfileModel.findByAccountId(
      harness.playerTwo.accountId
    );
    assert.equal(recoveredPlayerTwo.eloRating, expected.loserRating);

    const recoveredOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerTwoHeaders
    );
    assert.equal(recoveredOutcome.body.outcomeStatus, 'finalized');
  } finally {
    await harness.close();
  }
});
