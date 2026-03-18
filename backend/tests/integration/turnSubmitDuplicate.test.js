/* Purpose: Verify UC-06 duplicate submissions reject canonical repeats with prior chain references. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('duplicate canonical player submissions are rejected with prior chain metadata', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-duplicate-first'
      }),
      harness.submitterHeaders
    );

    const duplicateResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      {
        submissionId: 'submission-duplicate-second',
        submittedPlayerText: 'Leon Draisaitl',
        turnId: 'turn-2'
      },
      harness.opponentHeaders
    );

    assert.equal(duplicateResponse.status, 409);
    assert.equal(duplicateResponse.body.validationStatus, 'rejected');
    assert.equal(duplicateResponse.body.errors[0].reasonCode, 'duplicate_player_in_chain');
    assert.equal(typeof duplicateResponse.body.errors[0].priorChainEntryId, 'string');
    assert.equal(typeof duplicateResponse.body.errors[0].priorOrderIndex, 'number');
  } finally {
    await harness.close();
  }
});
