/* Purpose: Verify the UC-35 ambiguous-identity response contract for blocked submissions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness,
  seedAmbiguousPlayers
} from '../helpers/uc35-test-harness.js';

test('ambiguous submissions return the documented disambiguation payload', async () => {
  const harness = await createUc35Harness();

  try {
    seedAmbiguousPlayers(harness.context);

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-ambiguous',
        submittedPlayerText: 'John Smith'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.submissionId, 'submission-ambiguous');
    assert.equal(response.body.validationStatus, 'ambiguous');
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.stateChanged, false);
    assert.equal(Array.isArray(response.body.disambiguation.candidates), true);
    assert.equal(response.body.disambiguation.candidates.length, 2);
    assert.equal(typeof response.body.disambiguation.expiresAt, 'string');
    assert.equal(Number.isNaN(Date.parse(response.body.disambiguation.expiresAt)), false);
  } finally {
    await harness.close();
  }
});
