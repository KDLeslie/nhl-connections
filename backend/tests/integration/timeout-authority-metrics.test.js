/* Purpose: Measure SC-002 server-authority consistency for expiry boundary handling in UC-10 submissions. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import { createTurnSubmissionPayload } from '../helpers/turn-submission-harness.js';
import { createTurnTimeoutHarness } from '../helpers/turn-timeout-harness.js';

test('late submission is rejected based on authoritative server timer and returns a timeout result', async () => {
  const harness = await createTurnTimeoutHarness({
    turnDurationMilliseconds: 1000
  });

  try {
    harness.clock.advanceByMilliseconds(1000);

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'timeout-authority-after-expiry',
        turnId: harness.turnId
      }),
      harness.submitterHeaders
    );

    assert.equal(response.status, 409);
    assert.equal(response.body.validationStatus, 'timeout');
    assert.equal(
      Date.parse(response.body.timeoutResult.resolvedAt) >= Date.parse(harness.timerState.expiresAt),
      true
    );
  } finally {
    await harness.close();
  }
});
