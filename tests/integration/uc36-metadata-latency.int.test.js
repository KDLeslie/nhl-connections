/* Purpose: Verify UC-36 latency observations track the 1-second metadata display threshold. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc36Harness
} from '../helpers/uc36-test-harness.js';

test('metadata latency observations summarize how many accepted connections meet the 1-second target', async () => {
  const harness = await createUc36Harness();

  try {
    await postMatchSubmission(
      harness.app,
      harness.matchId,
      createSubmissionPayload({
        submissionId: 'submission-latency'
      }),
      harness.submitterHeaders
    );
    harness.context.validation.services.connectionMetadataService.recordLatencyObservation({
      acceptedAt: '2026-03-16T12:00:00.000Z',
      displayLatencyMs: 1500,
      publishedAt: '2026-03-16T12:00:01.500Z',
      submissionId: 'submission-latency-slow'
    });

    const summary =
      harness.context.validation.services.connectionMetadataService.getLatencySummary();

    assert.equal(summary.totalCount, 2);
    assert.equal(summary.withinThresholdCount, 1);
    assert.equal(summary.thresholdMs, 1000);
  } finally {
    await harness.close();
  }
});
