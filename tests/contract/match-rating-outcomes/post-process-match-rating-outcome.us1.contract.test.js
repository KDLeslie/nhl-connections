/* Purpose: Verify UC-26 process contract semantics for finalized match rating processing. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchRatingOutcomeProcess } from '../../../backend/tests/helpers/http.js';
import { createUc26Harness } from '../../helpers/uc26-test-harness.js';

test('POST /api/ranked-matches/{matchId}/rating-outcomes/process completes finalized processing for system callers', async () => {
  const harness = await createUc26Harness();

  try {
    const response = await postMatchRatingOutcomeProcess(
      harness.app,
      harness.matchId,
      harness.buildProcessPayload(),
      {
        ...harness.systemHeaders,
        'x-request-id': 'uc26-process-finalized'
      }
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.processingStatus, 'completed');
    assert.equal(response.body.processedParticipantCount, 2);
    assert.equal(response.body.matchId, harness.matchId);
    assert.equal(typeof response.body.finalizedAt, 'string');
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
