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

    assert.deepEqual(eventPayload, {
      participantId: 'participant-submitter',
      retryContext: {
        reasonCode: 'nhl_validation_temporarily_unavailable',
        retryMode: 'auto_retry_then_manual',
        stateExpectation: 'match_progress_unchanged'
      },
      stateChanged: false,
      submissionId: 'submission-event',
      turnAdvanced: false,
      validationStatus: 'validation_unavailable'
    });
  } finally {
    await harness.close();
  }
});
