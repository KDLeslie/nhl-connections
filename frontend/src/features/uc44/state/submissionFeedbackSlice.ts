/* Purpose: Keep UC-44 invalid-feedback message groups and retry-status state deterministic in the client. */

import type {
  SubmissionRetryStatusResult,
  TurnSubmissionResult
} from '../../../services/turnSubmission';
import { UC44_MESSAGE_AUTO_DISMISS_MS } from '../constants';

export interface SubmissionErrorGroupViewState {
  dismissAtMs: number;
  dismissalTimerRestarted: boolean;
  errors: Extract<TurnSubmissionResult, { kind: 'rejected' }>['errors'];
  messageAutoDismissSeconds: number;
  messageGroupId: string | null;
  replacedPriorMessageGroup: boolean;
  replacedPriorMessageGroupId: string | null;
  submissionId: string;
  validationStatus: Extract<TurnSubmissionResult, { kind: 'rejected' }>['validationStatus'];
}

export interface SubmissionFeedbackState {
  activeErrorGroup: SubmissionErrorGroupViewState | null;
  retryStatus: SubmissionRetryStatusResult | null;
}

export function createInitialSubmissionFeedbackState(): SubmissionFeedbackState {
  return {
    activeErrorGroup: null,
    retryStatus: null
  };
}

export function clearSubmissionFeedback(): SubmissionFeedbackState {
  return createInitialSubmissionFeedbackState();
}

export function dismissExpiredSubmissionFeedback(
  state: SubmissionFeedbackState,
  nowMs = Date.now()
): SubmissionFeedbackState {
  if (!state.activeErrorGroup || state.activeErrorGroup.dismissAtMs > nowMs) {
    return state;
  }

  return {
    ...state,
    activeErrorGroup: null
  };
}

export function updateSubmissionRetryStatus(
  state: SubmissionFeedbackState,
  retryStatus: SubmissionRetryStatusResult | null
): SubmissionFeedbackState {
  return {
    ...state,
    retryStatus
  };
}

export function applySubmissionResult(
  state: SubmissionFeedbackState,
  result: TurnSubmissionResult | null,
  nowMs = Date.now()
): SubmissionFeedbackState {
  if (!result) {
    return state;
  }

  if (result.kind === 'accepted' || result.kind === 'ambiguous' || result.kind === 'rate_limited') {
    return createInitialSubmissionFeedbackState();
  }

  if (result.kind === 'validation_unavailable') {
    return {
      activeErrorGroup: null,
      retryStatus: {
        boundaryInclusiveMs: result.retryContext.boundaryInclusiveMs ?? 30_000,
        manualRetryRequired: result.retryContext.manualRetryRequired === true,
        manualRetryStartsWhenElapsedMsGt:
          result.retryContext.manualRetryStartsWhenElapsedMsGt ?? 30_000,
        retryWindowRemainingMs: result.retryContext.retryWindowRemainingMs ?? null,
        retryWindowRemainingSeconds: result.retryContext.retryWindowRemainingSeconds ?? null,
        submissionId: result.submissionId,
        validationStatus:
          result.retryContext.manualRetryRequired === true ? 'ready_for_manual_retry' : 'retrying'
      }
    };
  }

  const normalizedErrors = Array.isArray(result.errors) ? result.errors : [];

  return {
    activeErrorGroup: {
      dismissAtMs:
        nowMs +
        ((result.messageAutoDismissSeconds ?? UC44_MESSAGE_AUTO_DISMISS_MS / 1_000) * 1_000),
      dismissalTimerRestarted: result.dismissalTimerRestarted === true,
      errors: normalizedErrors,
      messageAutoDismissSeconds: result.messageAutoDismissSeconds ?? 3,
      messageGroupId: result.messageGroupId ?? null,
      replacedPriorMessageGroup: result.replacedPriorMessageGroup === true,
      replacedPriorMessageGroupId: result.replacedPriorMessageGroupId ?? null,
      submissionId: result.submissionId,
      validationStatus: result.validationStatus
    },
    retryStatus: null
  };
}
