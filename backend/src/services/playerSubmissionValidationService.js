/* Purpose: Orchestrate UC-44 invalid-submission lifecycle state, retry windows, reconnect context, and signal reads. */

import { ApiError } from '../api/error-handler.js';
import { createMessageGroupLifecycle } from '../validation/uc44/message-group-lifecycle.js';
import {
  UC44_RETRY_REASON_CODE,
  UC44_RETRY_WINDOW_MS,
  UC44_TIMER_BEHAVIOR
} from '../validation/uc44/policies.js';
import { evaluateRetryBoundary } from '../validation/uc44/retry-boundary.js';
import { selectGuidance } from '../validation/uc44/guidance-policy.js';
import { createOperationalSignalsService } from './operationalSignalsService.js';

function cloneValue(value) {
  return structuredClone(value);
}

/**
 * Create the UC-44 submission-validation state service.
 * @param {{
 *   clock: { now: () => Date },
 *   matchRuntimeService: ReturnType<import('./validation/matchRuntimeService.js').createMatchRuntimeService>,
 *   turnAvailabilityService: { shouldBlock: (matchId: string) => boolean },
 *   messageGroupLifecycle?: ReturnType<import('../validation/uc44/message-group-lifecycle.js').createMessageGroupLifecycle>,
 *   operationalSignalsService?: ReturnType<import('./operationalSignalsService.js').createOperationalSignalsService>
 * }} options
 */
export function createPlayerSubmissionValidationService({
  clock,
  matchRuntimeService,
  turnAvailabilityService,
  messageGroupLifecycle = createMessageGroupLifecycle(),
  operationalSignalsService = createOperationalSignalsService()
}) {
  const retryWindowsBySubmissionId = new Map();

  function buildNotFoundError(message) {
    return new ApiError({
      errorCode: 'submission_not_found',
      message,
      status: 404
    });
  }

  function buildRetryContext(retryWindow, serverTimestamp) {
    const boundary = evaluateRetryBoundary({
      elapsedMs: Date.parse(serverTimestamp) - Date.parse(retryWindow.autoRetryStartedAt)
    });
    const guidance = selectGuidance({
      manualRetryRequired: boundary.manualRetryRequired,
      reasonCategory: 'validation_unavailable'
    });

    return {
      autoRetryDeadlineAt: retryWindow.autoRetryDeadlineAt,
      autoRetryStartedAt: retryWindow.autoRetryStartedAt,
      autoRetryWindowSeconds: UC44_RETRY_WINDOW_MS / 1_000,
      boundaryInclusiveMs: boundary.boundaryInclusiveMs,
      guidanceMessage: guidance.nextStep,
      manualRetryRequired: boundary.manualRetryRequired,
      manualRetryStartsWhenElapsedMsGt: boundary.manualRetryStartsWhenElapsedMsGt,
      reasonCode: UC44_RETRY_REASON_CODE,
      retryMode: 'auto_retry_then_manual',
      retryWindowRemainingMs: boundary.manualRetryRequired ? null : boundary.retryWindowRemainingMs,
      retryWindowRemainingSeconds: boundary.manualRetryRequired
        ? null
        : boundary.retryWindowRemainingSeconds,
      stateExpectation: 'match_progress_unchanged'
    };
  }

  function ensureRetryWindow({ matchId, participantId, serverTimestamp, submissionId }) {
    const existingWindow = retryWindowsBySubmissionId.get(submissionId);
    if (existingWindow) {
      return existingWindow;
    }

    const createdWindow = {
      autoRetryDeadlineAt: new Date(Date.parse(serverTimestamp) + UC44_RETRY_WINDOW_MS).toISOString(),
      autoRetryStartedAt: serverTimestamp,
      matchId,
      participantId,
      retryTerminalOutcome: null,
      retryTerminalRecordedAt: null,
      submissionId
    };
    retryWindowsBySubmissionId.set(submissionId, createdWindow);
    return createdWindow;
  }

  function buildRejectedEnvelope({
    errors,
    matchId,
    participantId,
    serverTimestamp,
    status = 409,
    submissionId,
    validationStatus = 'rejected'
  }) {
    const lifecycle = messageGroupLifecycle.registerGroup({
      matchId,
      participantId,
      serverTimestamp,
      submissionId,
      validationStatus
    });

    operationalSignalsService.recordRejectedReasonCategories({
      errors,
      matchId,
      participantId,
      recordedAt: serverTimestamp,
      submissionId
    });
    operationalSignalsService.recordTimerIntegrityUnchanged({
      matchId,
      participantId,
      recordedAt: serverTimestamp,
      submissionId
    });

    return {
      body: {
        dismissalTimerRestarted: lifecycle.dismissalTimerRestarted,
        errors: cloneValue(errors),
        message: errors[0]?.message ?? null,
        messageAutoDismissSeconds: lifecycle.messageAutoDismissSeconds,
        messageGroupId: lifecycle.messageGroupId,
        reasonCode: errors[0]?.reasonCode ?? null,
        replacedPriorMessageGroup: lifecycle.replacedPriorMessageGroup,
        replacedPriorMessageGroupId: lifecycle.replacedPriorMessageGroupId,
        stateChanged: false,
        submissionId,
        timerBehavior: UC44_TIMER_BEHAVIOR,
        turnAdvanced: false,
        validationStatus
      },
      status
    };
  }

  return {
    buildRejectedResponse(input) {
      const serverTimestamp = input.serverTimestamp ?? clock.now().toISOString();
      return buildRejectedEnvelope({
        ...input,
        serverTimestamp
      });
    },
    buildUnavailableResponse({ matchId, participantId, serverTimestamp, submissionId }) {
      const occurredAt = serverTimestamp ?? clock.now().toISOString();
      const retryWindow = ensureRetryWindow({
        matchId,
        participantId,
        serverTimestamp: occurredAt,
        submissionId
      });
      const retryContext = buildRetryContext(retryWindow, occurredAt);
      const lifecycle = messageGroupLifecycle.registerGroup({
        matchId,
        participantId,
        serverTimestamp: occurredAt,
        submissionId,
        validationStatus: 'validation_unavailable'
      });

      operationalSignalsService.recordTimerIntegrityUnchanged({
        matchId,
        participantId,
        recordedAt: occurredAt,
        submissionId
      });

      return {
        body: {
          dismissalTimerRestarted: lifecycle.dismissalTimerRestarted,
          message: retryContext.guidanceMessage,
          messageAutoDismissSeconds: lifecycle.messageAutoDismissSeconds,
          messageGroupId: lifecycle.messageGroupId,
          reasonCode: UC44_RETRY_REASON_CODE,
          replacedPriorMessageGroup: lifecycle.replacedPriorMessageGroup,
          replacedPriorMessageGroupId: lifecycle.replacedPriorMessageGroupId,
          retryContext,
          stateChanged: false,
          submissionId,
          timerBehavior: UC44_TIMER_BEHAVIOR,
          turnAdvanced: false,
          validationStatus: 'validation_unavailable'
        },
        status: 503
      };
    },
    cancelSubmission({ matchId, participantId, submissionId }) {
      const submission = matchRuntimeService.getSubmission(matchId, submissionId);
      if (!submission) {
        throw buildNotFoundError(`No submission exists for ${submissionId}.`);
      }
      if (submission.participantId !== participantId) {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Only the submitting participant may cancel this submission.',
          status: 403
        });
      }
      if (submission.outcome && submission.outcome !== 'blocked_ambiguous_identity') {
        throw new ApiError({
          errorCode: 'submission_not_cancelable',
          message: 'Only active disambiguation submissions can be canceled.',
          status: 409
        });
      }

      const response = {
        body: {
          stateChanged: false,
          submissionId,
          validationPerformed: false,
          validationStatus: 'canceled'
        },
        status: 200
      };

      matchRuntimeService.finalizeSubmission({
        eventPayload: {
          participantId,
          stateChanged: false,
          submissionId,
          turnAdvanced: false,
          validationStatus: 'canceled'
        },
        matchId,
        outcome: 'canceled',
        response,
        submissionId
      });
      messageGroupLifecycle.clear({
        matchId,
        participantId
      });

      return response;
    },
    clearParticipantContext({ matchId, participantId }) {
      messageGroupLifecycle.clear({
        matchId,
        participantId
      });
    },
    getReconnectContext({ matchId, participantId }) {
      const activeGroup = messageGroupLifecycle.getActiveGroup({
        matchId,
        participantId,
        serverTimestamp: clock.now().toISOString()
      });
      if (!activeGroup) {
        return null;
      }

      const submission = matchRuntimeService.getSubmission(matchId, activeGroup.submissionId);
      if (!submission?.response?.body) {
        return null;
      }

      return cloneValue(submission.response.body);
    },
    getRetryStatus({ matchId, participantId, submissionId }) {
      const retryWindow = retryWindowsBySubmissionId.get(submissionId);
      if (!retryWindow || retryWindow.matchId !== matchId) {
        throw buildNotFoundError(`No retry window exists for ${submissionId}.`);
      }
      if (retryWindow.participantId !== participantId) {
        throw new ApiError({
          errorCode: 'match_submission_forbidden',
          message: 'Only the submitting participant may read retry status for this submission.',
          status: 403
        });
      }

      const serverTimestamp = clock.now().toISOString();
      const recovered = turnAvailabilityService.shouldBlock(matchId) !== true;
      const retryContext = buildRetryContext(retryWindow, serverTimestamp);

      let validationStatus = 'retrying';
      if (recovered) {
        validationStatus = 'recovered';
      } else if (retryContext.manualRetryRequired) {
        validationStatus = 'ready_for_manual_retry';
      }

      if (
        (validationStatus === 'recovered' || validationStatus === 'ready_for_manual_retry') &&
        retryWindow.retryTerminalOutcome !== validationStatus
      ) {
        retryWindow.retryTerminalOutcome = validationStatus;
        retryWindow.retryTerminalRecordedAt = serverTimestamp;
        operationalSignalsService.recordRetryTerminalOutcome({
          matchId,
          participantId,
          recordedAt: serverTimestamp,
          signalValue:
            validationStatus === 'recovered' ? 'recovered' : 'manual_retry_required',
          submissionId
        });
      }

      return {
        body: {
          boundaryInclusiveMs: retryContext.boundaryInclusiveMs,
          manualRetryRequired: validationStatus === 'ready_for_manual_retry',
          manualRetryStartsWhenElapsedMsGt: retryContext.manualRetryStartsWhenElapsedMsGt,
          retryWindowRemainingMs:
            validationStatus === 'recovered' ? null : retryContext.retryWindowRemainingMs,
          retryWindowRemainingSeconds:
            validationStatus === 'recovered' ? null : retryContext.retryWindowRemainingSeconds,
          submissionId,
          validationStatus
        },
        status: 200
      };
    },
    getSubmissionSignals({ matchId, submissionId }) {
      return {
        body: {
          signals: operationalSignalsService.listSubmissionSignals({
            matchId,
            submissionId
          }).map((signal) => ({
            recordedAt: signal.recordedAt,
            signalType: signal.signalType,
            signalValue: signal.signalValue
          })),
          submissionId
        },
        status: 200
      };
    }
  };
}
