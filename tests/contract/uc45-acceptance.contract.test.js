/* Purpose: Verify the UC-45 accepted submission contract payload. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('valid non-duplicate submissions return accepted response metadata', async () => {
  const harness = await createUc45Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc45SubmissionPayload({
        submissionId: 'uc45-accepted-contract',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 202);
    assert.equal(response.body.validationStatus, 'accepted');
    assert.equal(response.body.stateChanged, true);
    assert.equal(response.body.turnAdvanced, true);
    assert.equal(typeof response.body.canonicalPlayerId, 'string');
    assert.equal(typeof response.body.serverAcceptedAt, 'string');
  } finally {
    await harness.close();
  }
});
