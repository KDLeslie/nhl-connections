/* Purpose: Verify UC-39 latency observations track the 1-second explanation display threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc39Harness
} from '../helpers/uc39-test-harness.js';

test('explanation latency observations summarize how many accepted connections meet the 1-second target', async () => {
  const harness = await createUc39Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-explanation-latency'
      }),
      harness.submitterHeaders
    );
    harness.context.validation.services.connectionExplanationService.recordLatencyObservation({
      acceptedAt: '2026-03-16T12:00:00.000Z',
      displayLatencyMs: 1400,
      publishedAt: '2026-03-16T12:00:01.400Z',
      submissionId: 'submission-explanation-latency-slow'
    });

    const summary =
      harness.context.validation.services.connectionExplanationService.getLatencySummary();

    assert.equal(summary.totalCount, 2);
    assert.equal(summary.withinThresholdCount, 1);
    assert.equal(summary.thresholdMs, 1000);
  } finally {
    await harness.close();
  }
});
