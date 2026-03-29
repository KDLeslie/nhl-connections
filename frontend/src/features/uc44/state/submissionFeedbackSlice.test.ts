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

  it('maps unavailable results with manual retry required to ready_for_manual_retry', () => {
    const withManualRetry = applySubmissionResult(createInitialSubmissionFeedbackState(), {
      kind: 'validation_unavailable',
      retryContext: {
        manualRetryRequired: true,
        reasonCode: 'validation_unavailable',
        retryMode: 'manual_retry_allowed',
        retryWindowRemainingMs: 0,
        retryWindowRemainingSeconds: 0,
        stateExpectation: 'match_progress_unchanged'
      },
      stateChanged: false,
      submissionId: 'submission-manual-retry',
      turnAdvanced: false,
      validationStatus: 'validation_unavailable'
    });

    expect(withManualRetry.retryStatus).toMatchObject({
      manualRetryRequired: true,
      submissionId: 'submission-manual-retry',
      validationStatus: 'ready_for_manual_retry'
    });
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

  it('keeps state unchanged when there is no active error group or the group is not yet expired', () => {
    const initialState = createInitialSubmissionFeedbackState();
    expect(dismissExpiredSubmissionFeedback(initialState, 10_000)).toBe(initialState);

    const notExpiredState = {
      activeErrorGroup: {
        dismissAtMs: 20_000,
        dismissalTimerRestarted: false,
        errors: [],
        messageAutoDismissSeconds: 3,
        messageGroupId: 'group-active',
        replacedPriorMessageGroup: false,
        replacedPriorMessageGroupId: null,
        submissionId: 'submission-active',
        validationStatus: 'rejected' as const
      },
      retryStatus: null
    };

    expect(dismissExpiredSubmissionFeedback(notExpiredState, 19_999)).toBe(notExpiredState);
  });

  it('returns the existing state when applySubmissionResult is called with null', () => {
    const existingState = {
      activeErrorGroup: null,
      retryStatus: {
        boundaryInclusiveMs: 30_000,
        manualRetryRequired: false,
        manualRetryStartsWhenElapsedMsGt: 30_000,
        retryWindowRemainingMs: 2_000,
        retryWindowRemainingSeconds: 2,
        submissionId: 'submission-keep',
        validationStatus: 'retrying' as const
      }
    };

    expect(applySubmissionResult(existingState, null)).toBe(existingState);
  });
});
