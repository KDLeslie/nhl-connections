/* Purpose: Verify the UC-35 real-time event payload contract for unavailable outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('authoritative validation-result events expose the documented unavailable payload', async () => {
  const harness = await createUc35Harness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'evidence_lookup_service'
    });

    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-event'
      }),
      harness.submitterHeaders
    );

    const [eventPayload] =
      harness.context.validation.realtime.connectionValidationPublisher.listPublishedEvents(
        harness.matchId
      );

    assert.equal(eventPayload.participantId, 'participant-submitter');
    assert.equal(eventPayload.stateChanged, false);
    assert.equal(eventPayload.submissionId, 'submission-event');
    assert.equal(eventPayload.turnAdvanced, false);
    assert.equal(eventPayload.validationStatus, 'validation_unavailable');
    assert.equal(eventPayload.timerBehavior, 'running_unchanged');
    assert.equal(eventPayload.retryContext.reasonCode, 'validation_unavailable');
    assert.equal(eventPayload.retryContext.retryMode, 'auto_retry_then_manual');
    assert.equal(eventPayload.retryContext.stateExpectation, 'match_progress_unchanged');
  } finally {
    await harness.close();
  }
});
