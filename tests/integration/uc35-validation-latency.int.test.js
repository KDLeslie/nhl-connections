/* Purpose: Verify UC-35 accepted and rejected outcomes are recorded for latency instrumentation. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { postMatchSubmission } from '../../backend/tests/helpers/http.js';
import {
  createSubmissionPayload,
  createUc35Harness
} from '../helpers/uc35-test-harness.js';

test('available accepted and rejected outcomes are tracked for the 2-second latency goal', async () => {
  const harness = await createUc35Harness();

  try {
    for (let index = 0; index < 300; index += 1) {
      if (index % 2 === 0) {
        await postMatchSubmission(
          harness.app,
          harness.matchId,
          createSubmissionPayload({
            submissionId: `submission-rejected-${index}`,
            submittedPlayerText: 'Matt Savoie'
          }),
          harness.submitterHeaders
        );
        continue;
      }

      const acceptedMatchId = `match-latency-${index}`;
      harness.context.validation.services.matchRuntimeService.createMatch({
        currentPlayerId: '8478402',
        matchId: acceptedMatchId,
        participants: [
          {
            accountId: 'account-uc35-submitter',
            participantId: 'participant-submitter',
            role: 'registered_user'
          },
          {
            accountId: 'account-uc35-opponent',
            participantId: 'participant-opponent',
            role: 'registered_user'
          }
        ],
        turnId: 'turn-1'
      });
      await postMatchSubmission(
        harness.app,
        acceptedMatchId,
        createSubmissionPayload({
          submissionId: `submission-accepted-${index}`
        }),
        harness.submitterHeaders
      );
    }

    const summary =
      harness.context.validation.services.validationLatencyMetricsService.summarize();

    assert.equal(summary.attemptCount, 300);
    assert.equal(summary.withinThresholdCount, 300);
    assert.equal(summary.withinThresholdRate, 1);
  } finally {
    await harness.close();
  }
});
