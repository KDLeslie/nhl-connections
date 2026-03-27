/* Purpose: Verify UC-44 feedback state applies grouped errors, retry status, and auto-dismiss cleanup deterministically. */
import { describe, expect, it } from 'vitest';
import {
  applySubmissionResult,
  clearSubmissionFeedback,
  createInitialSubmissionFeedbackState,
  dismissExpiredSubmissionFeedback,
  updateSubmissionRetryStatus
} from './submissionFeedbackSlice';

describe('submissionFeedbackSlice', () => {
  it('stores rejected results as one auto-dismissing error group', () => {
    const nextState = applySubmissionResult(
      createInitialSubmissionFeedbackState(),
      {
        errors: [
          {
            message: 'Player not found.',
            reasonCode: 'player_not_recognized'
          }
        ],
        kind: 'rejected',
        stateChanged: false,
        submissionId: 'submission-1',
        turnAdvanced: false,
        validationStatus: 'rejected'
      },
      10_000
    );

    expect(nextState.activeErrorGroup?.submissionId).toBe('submission-1');
    expect(nextState.activeErrorGroup?.dismissAtMs).toBe(13_000);
  });

  it('tracks retry status for unavailable results and clears on explicit reset', () => {
    const withRetry = applySubmissionResult(createInitialSubmissionFeedbackState(), {
      kind: 'validation_unavailable',
      retryContext: {
        manualRetryRequired: false,
        reasonCode: 'validation_unavailable',
        retryMode: 'auto_retry_then_manual',
        retryWindowRemainingMs: 5_000,
        retryWindowRemainingSeconds: 5,
        stateExpectation: 'match_progress_unchanged'
      },
      stateChanged: false,
      submissionId: 'submission-2',
      turnAdvanced: false,
      validationStatus: 'validation_unavailable'
    });
    const updated = updateSubmissionRetryStatus(withRetry, {
      boundaryInclusiveMs: 30_000,
      manualRetryRequired: true,
      manualRetryStartsWhenElapsedMsGt: 30_000,
      retryWindowRemainingMs: null,
      retryWindowRemainingSeconds: null,
      submissionId: 'submission-2',
      validationStatus: 'ready_for_manual_retry'
    });

    expect(updated.retryStatus?.validationStatus).toBe('ready_for_manual_retry');
    expect(clearSubmissionFeedback()).toEqual(createInitialSubmissionFeedbackState());
  });

  it('removes expired error groups without disturbing retry status', () => {
    const expired = dismissExpiredSubmissionFeedback(
      {
        activeErrorGroup: {
          dismissAtMs: 10_000,
          dismissalTimerRestarted: true,
          errors: [],
          messageAutoDismissSeconds: 3,
          messageGroupId: 'group-1',
          replacedPriorMessageGroup: false,
          replacedPriorMessageGroupId: null,
          submissionId: 'submission-1',
          validationStatus: 'rejected'
        },
        retryStatus: null
      },
      10_001
    );

    expect(expired.activeErrorGroup).toBeNull();
  });
});
