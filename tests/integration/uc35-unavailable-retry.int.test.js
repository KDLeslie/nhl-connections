/* Purpose: Verify UC-35 fail-closed outage handling and post-recovery resubmission behavior. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('temporary validation outages preserve match state and allow accepted retry after recovery', async () => {
  const harness = await createUc35Harness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'nhl_data_store'
    });
    const beforeUnavailable = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );

    const unavailableResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-unavailable-retry'
      }),
      harness.submitterHeaders
    );
    const afterUnavailable = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );

    harness.context.validation.services.nhlEvidenceLookupService.clearOverrides();
    harness.context.validation.services.turnAvailabilityService.clearUnavailable(
      harness.matchId,
      '2026-03-15T18:00:30.000Z'
    );

    const acceptedResponse = await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-retry-accepted'
      }),
      harness.submitterHeaders
    );
    const afterRecovery = harness.context.validation.services.matchRuntimeService.getMatch(
      harness.matchId
    );

    assert.equal(unavailableResponse.status, 503);
    assert.equal(afterUnavailable.currentPlayerId, beforeUnavailable.currentPlayerId);
    assert.equal(afterUnavailable.turnId, beforeUnavailable.turnId);
    assert.equal(acceptedResponse.status, 202);
    assert.equal(afterRecovery.currentPlayerId, '8477934');
    assert.equal(afterRecovery.turnId, 'turn-2');
  } finally {
    await harness.close();
  }
});
