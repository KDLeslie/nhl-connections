/* Purpose: Verify UC-11 validation-unavailable responses leave state unchanged and log operational events. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('validation dependency failures reject with validation_unavailable and do not modify chain state', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    const before = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });

    const response = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'uc11-integration-unavailable'
      }),
      harness.submitterHeaders
    );
    const after = harness.context.validation.services.matchRuntimeService.getMatch(harness.matchId);
    const events = harness.context.validation.observability.turnSubmissionLogger.listEvents();

    assert.equal(response.status, 503);
    assert.equal(response.body.validationStatus, 'validation_unavailable');
    assert.deepEqual(after.chainPlayerIds, before.chainPlayerIds);
    assert.equal(events.some((event) => event.eventType === 'turn_validation_unavailable'), true);
  } finally {
    await harness.close();
  }
});
