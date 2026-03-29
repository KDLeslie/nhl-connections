/* Purpose: Verify UC-44 exposes per-submission operational signals for rejection and retry outcomes. */
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getMatchSubmissionOperationalSignals,
  getMatchSubmissionRetryStatus,
  postMatchSubmission
} from '../../../backend/tests/helpers/http.js';
import {
  createUc44Harness,
  createUc44SubmissionPayload
} from '../../helpers/uc44-test-harness.js';

test('operational signals include rejection reasons, timer integrity, and retry terminal outcomes', async () => {
  const harness = await createUc44Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-signal-rejected',
        submittedPlayerText: 'No Such Player'
      }),
      harness.submitterHeaders
    );
    harness.context.validation.services.turnAvailabilityService.markUnavailable(
      harness.matchId,
      harness.clock.now().toISOString()
    );
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createUc44SubmissionPayload({
        submissionId: 'submission-signal-retry',
        submittedPlayerText: 'Leon Draisaitl'
      }),
      harness.submitterHeaders
    );
    harness.clock.advanceByMilliseconds(30_001);
    await getMatchSubmissionRetryStatus(
      harness.app,
      harness.matchId,
      'submission-signal-retry',
      harness.submitterHeaders
    );

    const rejectedSignals = await getMatchSubmissionOperationalSignals(
      harness.app,
      harness.matchId,
      'submission-signal-rejected',
      harness.submitterHeaders
    );
    const retrySignals = await getMatchSubmissionOperationalSignals(
      harness.app,
      harness.matchId,
      'submission-signal-retry',
      harness.submitterHeaders
    );

    assert.deepEqual(
      rejectedSignals.body.signals.map((signal) => signal.signalType),
      ['rejected_reason_category', 'timer_integrity_outcome']
    );
    assert.equal(retrySignals.body.signals.at(-1)?.signalValue, 'manual_retry_required');
  } finally {
    await harness.close();
  }
});
