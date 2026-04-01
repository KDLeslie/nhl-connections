/* Purpose: Verify UC-26 pending and hold responses for non-final processing states. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchRatingOutcomeProcess } from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('POST /api/ranked-matches/{matchId}/rating-outcomes/process returns pending persistence when storage fails', async () => {
  const harness = await createUc26Harness({
    testControls: {
      matchRatingPersistenceFailuresRemainingByAccountId: {
        'account-uc26-bravo': 1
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

    assert.equal(response.status, 202);
    assert.equal(response.body.processingStatus, 'pending_persistence');
    assert.equal(response.body.messageCode, 'RATING_PENDING');
    assert.equal(typeof response.body.pendingParticipantCount, 'number');
  } finally {
    await harness.close();
  }
});

test('POST /api/ranked-matches/{matchId}/rating-outcomes/process holds adjudication results', async () => {
  const harness = await createUc26Harness();

  try {
    const response = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload({
        resultStatus: 'invalidated'
      }),
      harness.systemHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.processingStatus, 'held_for_adjudication');
    assert.equal(response.body.messageCode, 'RATING_UNDER_REVIEW');
  } finally {
    await harness.close();
  }
});

test('POST /api/ranked-matches/{matchId}/rating-outcomes/process holds missing participant rating state', async () => {
  const harness = await createUc26Harness({
    playerTwoProfile: false
  });

  try {
    const response = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload(),
      harness.systemHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.processingStatus, 'held_for_missing_rating_state');
    assert.equal(response.body.messageCode, 'RATING_PENDING');
    assert.equal(response.body.retryable, false);
  } finally {
    await harness.close();
  }
});

test('POST /api/ranked-matches/{matchId}/rating-outcomes/process rejects non-system callers', async () => {
  const harness = await createUc26Harness();

  try {
    const response = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload(),
      harness.playerOneHeaders
    );

    assert.equal(response.status, 403);
    assert.equal(response.body.errorCode, 'MATCH_RATING_OUTCOME_FORBIDDEN');
  } finally {
    await harness.close();
  }
});
