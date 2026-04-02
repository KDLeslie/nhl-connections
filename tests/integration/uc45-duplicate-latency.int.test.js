/* Purpose: Verify UC-45 duplicate feedback latency threshold (SC-006). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import { createUc45Harness, createUc45SubmissionPayload } from '../helpers/uc45-test-harness.js';

test('duplicate feedback latency stays under 100ms at p95 for 200 events', async () => {
  const harness = await createUc45Harness({
    chainPlayerIds: ['8478402', '8477934']
  });

  try {
    for (let i = 0; i < 200; i += 1) {
      await postMatchSubmission(
        harness.app,
        harness.matchId,
        createUc45SubmissionPayload({
          submissionId: `uc45-dup-latency-${i}`,
          submittedPlayerText: 'Leon Draisaitl'
        }),
        harness.submitterHeaders
      );
    }

    const summary = harness.context.validation.services.submissionLatencyMetricsService.summarizeDuplicateLatency({
      percentile: 95
    });

    assert.equal(summary.count >= 200, true);
    assert.equal(summary.percentileValue <= 100, true);
  } finally {
    await harness.close();
  }
});
