/* Purpose: Verify UC-32 dependency-unavailable submissions respect the retry-window boundary contract. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '../../src/api/error-handler.js';
import {
  getSinglePlayerPracticeState,
  postSinglePlayerPracticeSubmission
} from '../helpers/http.js';
import { createPracticeHarness } from '../helpers/practice-harness.js';
import { createFakeClock } from '../helpers/test-app.js';

test('UC-32 dependency-unavailable submissions recover automatically when authoritative validation returns before the boundary', async () => {
  const clock = createFakeClock('2026-03-29T12:00:00.000Z');
  const harness = await createPracticeHarness({
    createAppOptions: {
      now: clock.now,
      sleep: async (delayMs) => {
        clock.advanceByMilliseconds(delayMs);
      }
    }
  });

  try {
    const started = await harness.startAttempt();
    const retryWindowStartedAtMs = clock.now().getTime();
    harness.context.practice.services.nhlValidationGateway.findTeammateEvidence = () => {
      if (clock.now().getTime() < retryWindowStartedAtMs + 1500) {
        throw new ApiError({
          errorCode: 'nhl_validation_temporarily_unavailable',
          message: 'NHL validation is temporarily unavailable.',
          status: 503
        });
      }

      return {
        qualifyingCandidates: [{}]
      };
    };

    const response = await postSinglePlayerPracticeSubmission(
      harness.app,
      started.body.practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );

    assert.equal(response.status, 200);
    assert.equal(response.body.submissionOutcome, 'accepted');
    assert.equal(response.body.currentPlayer.playerId, '8477934');
    assert.equal(response.body.stepCount, 1);
    assert.equal('retryWindowMs' in response.body, false);
    assert.equal('retryWindowClosed' in response.body, false);
  } finally {
    await harness.close();
  }
});

test('UC-32 dependency-unavailable submissions finalize at the retry-window boundary without mutating practice state', async () => {
  const clock = createFakeClock('2026-03-29T12:00:00.000Z');
  const harness = await createPracticeHarness({
    createAppOptions: {
      now: clock.now,
      sleep: async (delayMs) => {
        clock.advanceByMilliseconds(delayMs);
      }
    }
  });

  try {
    const started = await harness.startAttempt();
    const before = await getSinglePlayerPracticeState(
      harness.app,
      started.body.practiceAttemptId,
      harness.ownerHeaders
    );
    const retryWindowStartedAtMs = clock.now().getTime();
    harness.context.practice.services.nhlValidationGateway.findTeammateEvidence = () => {
      if (clock.now().getTime() <= retryWindowStartedAtMs + 2000) {
        throw new ApiError({
          errorCode: 'nhl_validation_temporarily_unavailable',
          message: 'NHL validation is temporarily unavailable.',
          status: 503
        });
      }

      return {
        qualifyingCandidates: [{}]
      };
    };

    const response = await postSinglePlayerPracticeSubmission(
      harness.app,
      started.body.practiceAttemptId,
      {
        submittedPlayerText: 'Leon Draisaitl'
      },
      harness.ownerHeaders
    );
    const after = await getSinglePlayerPracticeState(
      harness.app,
      started.body.practiceAttemptId,
      harness.ownerHeaders
    );

    assert.equal(response.status, 503);
    assert.equal(response.body.submissionOutcome, 'rejected_dependency_unavailable');
    assert.equal(response.body.reasonCategory, 'dependency_unavailable');
    assert.equal(response.body.nextStep, 'retry_submission');
    assert.equal(response.body.progressUnchanged, true);
    assert.equal(response.body.stateChanged, false);
    assert.equal(response.body.retryWindowMs, 2000);
    assert.equal(response.body.retryWindowClosed, true);
    assert.equal(response.body.feedbackLatencyMs, 2000);
    assert.deepEqual(after.body.chain, before.body.chain);
    assert.deepEqual(after.body.currentPlayer, before.body.currentPlayer);
    assert.equal(after.body.stepCount, before.body.stepCount);
  } finally {
    await harness.close();
  }
});
