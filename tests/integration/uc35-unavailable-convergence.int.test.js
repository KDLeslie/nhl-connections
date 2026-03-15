/* Purpose: Verify UC-35 unavailable outcomes converge across multiple real-time listeners. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('validation-unavailable results are delivered consistently to every subscribed participant', async () => {
  const harness = await createUc35Harness();

  try {
    harness.context.validation.services.nhlEvidenceLookupService.setFailureMode({
      dependencyName: 'evidence_lookup_service'
    });

    const listenerEvents = [[], []];
    const unsubscribeFirst =
      harness.context.validation.realtime.connectionValidationPublisher.subscribe(
        harness.matchId,
        (payload) => {
          listenerEvents[0].push(payload);
        }
      );
    const unsubscribeSecond =
      harness.context.validation.realtime.connectionValidationPublisher.subscribe(
        harness.matchId,
        (payload) => {
          listenerEvents[1].push(payload);
        }
      );

    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-unavailable-converged'
      }),
      harness.submitterHeaders
    );
    unsubscribeFirst();
    unsubscribeSecond();

    assert.equal(listenerEvents[0].length, 1);
    assert.deepEqual(listenerEvents[0], listenerEvents[1]);
    assert.equal(listenerEvents[0][0].validationStatus, 'validation_unavailable');
  } finally {
    await harness.close();
  }
});
