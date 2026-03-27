/* Purpose: Verify the UC-44 rejected submission contract exposes grouped player-facing guidance. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('unknown players return grouped rejection metadata and corrective guidance', async () => {
  const harness = await createUc44Harness();

  try {
    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-player-not-found',
        submittedPlayerText: 'Conor McDvid'
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'rejected_no_evidence');
    assert.equal(response.body.turnAdvanced, false);
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.timerBehavior, 'running_unchanged');
    assert.equal(response.body.messageAutoDismissSeconds, 3);
    assert.equal(typeof response.body.messageGroupId, 'string');
    assert.equal(response.body.replacedPriorMessageGroup, false);
    assert.equal(response.body.errors.length, 1);
    assert.equal(response.body.errors[0].reasonCategory, 'player_not_found');
    assert.match(response.body.errors[0].message, /player not found/i);
    assert.match(response.body.errors[0].nextStep, /spelling/i);
  } finally {
    await harness.close();
  }
});
