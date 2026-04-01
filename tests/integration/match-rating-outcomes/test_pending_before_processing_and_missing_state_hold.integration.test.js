/* Purpose: Verify pending-before-processing and missing-rating-state holds. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchRatingOutcome,
  postMatchRatingOutcomeProcess
} from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('retrieval before processing returns pending, and missing state holds the entire match', async () => {
  const harness = await createUc26Harness({
    playerTwoProfile: false
  });

  try {
    const preProcessingOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );

    assert.equal(preProcessingOutcome.status, 200);
    assert.equal(preProcessingOutcome.body.outcomeStatus, 'pending');
    assert.equal(preProcessingOutcome.body.pendingReason, 'processing_not_started');

    const holdResponse = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload(),
      harness.systemHeaders
    );

    assert.equal(holdResponse.status, 202);
    assert.equal(holdResponse.body.processingStatus, 'held_for_missing_rating_state');

    const heldOutcome = await getMatchRatingOutcome(
      harness.app,
      harness.matchId,
      harness.playerOneHeaders
    );
    assert.equal(heldOutcome.status, 200);
    assert.equal(heldOutcome.body.pendingReason, 'missing_rating_state');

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
