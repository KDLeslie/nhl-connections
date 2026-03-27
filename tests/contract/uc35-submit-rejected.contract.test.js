/* Purpose: Verify the UC-35 rejection contract for unsupported connections. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('unsupported submissions return the documented no-evidence rejection payload', async () => {
  const harness = await createUc35Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-rejected',
        submittedPlayerText: 'Matt Savoie'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.submissionId, 'submission-rejected');
    assert.equal(response.body.validationStatus, 'rejected');
    assert.equal(response.body.canonicalPlayerId, undefined);
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.reasonCode, 'no_qualifying_teammate_overlap');
    assert.match(response.body.message, /(choose a different player|submit a different player name)/iu);
  } finally {
    await harness.close();
  }
});
