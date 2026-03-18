/* Purpose: Verify UC-06 validation-unavailable handling blocks submissions until recovery is declared. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../helpers/http.js';
import {
  createTurnSubmissionHarness,
  createTurnSubmissionPayload
} from '../helpers/turn-submission-harness.js';

test('validation outages block follow-up submissions and allow recovery retries', async () => {
  const harness = await createTurnSubmissionHarness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });

    const unavailable = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-unavailable-first'
      }),
      harness.submitterHeaders
    );

    harness.context.validation.services.nhlEvidenceLookupService.clearOverrides();
    const stillBlocked = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-unavailable-still-blocked'
      }),
      harness.submitterHeaders
    );

    harness.context.validation.services.turnAvailabilityService.clearUnavailable(
      harness.matchId,
      '2026-03-15T18:01:00.000Z'
    );
    const recovered = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createTurnSubmissionPayload({
        submissionId: 'submission-unavailable-recovered'
      }),
      harness.submitterHeaders
    );

    assert.equal(unavailable.status, 503);
    assert.equal(stillBlocked.status, 503);
    assert.equal(recovered.status, 202);
  } finally {
    await harness.close();
  }
});
